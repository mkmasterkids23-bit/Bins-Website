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
import ZapierChatbot from "@/components/ZapierChatbot";
import { ThemeToggle } from "@/components/ThemeToggle";

/* ═══════════ ICON MAP ═══════════ */

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Brain, Bot, MessageSquare, BarChart3, Code2, Users, GraduationCap, Factory,
  Stethoscope, Scale, ShoppingCart, Globe, Clock, Rocket, Languages, ShieldCheck,
  Search, Lightbulb, Cpu, Zap, Shield, TrendingUp, Layers, Target, Workflow,
  Sparkles, Building2, Handshake, Key, Monitor, Database, Network, ArrowUpRight,
  ExternalLink, Settings, Eye, Mail, Phone, ArrowRight, CheckCircle2, ChevronRight,
  Linkedin, Instagram, MapPin, ArrowUp, Menu, X,
};

/* ═══════════ TYPES ═══════════ */

interface SiteSettings {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  linkedinUrl: string;
  instagramUrl: string;
}

interface StatData {
  icon: string;
  value: number;
  suffix: string;
  label: string;
  sub: string;
}

interface ServiceData {
  icon: string;
  title: string;
  description: string;
  fullDesc: string;
  imageUrl: string;
  features: string;
  deliverables: string;
}

interface AgentData {
  name: string;
  shortDesc: string;
  fullDesc: string;
  features: string;
  tech: string;
  isBuilt: boolean;
}

interface AgentCategoryData {
  icon: string;
  title: string;
  tag: string;
  description: string;
  imageUrl: string;
  gradient: string;
  agents: AgentData[];
}

interface ProcessStepData {
  num: string;
  title: string;
  description: string;
  icon: string;
}

interface TrustedByData {
  name: string;
}

interface OfficeData {
  city: string;
  address: string;
  phone: string;
}

interface DownloadData {
  id: string;
  title: string;
  description: string;
  fileName: string;
  filePath: string;
  fileSize: string;
  fileType: string;
  downloads: number;
}

interface FooterLinkData {
  group: string;
  label: string;
  href: string;
  external: boolean;
}

interface SubMenuItemData {
  label: string;
  href: string;
  external: boolean;
}

interface MenuItemData {
  label: string;
  href: string;
  external: boolean;
  children?: SubMenuItemData[];
}

export interface WebsiteProps {
  siteSettings: SiteSettings | null;
  stats: StatData[];
  services: ServiceData[];
  agentCategories: AgentCategoryData[];
  processSteps: ProcessStepData[];
  trustedBy: TrustedByData[];
  offices: OfficeData[];
  footerLinks: FooterLinkData[];
  menuItems: MenuItemData[];
  downloads: DownloadData[];
}

/* ═══════════ STATIC DATA ═══════════ */

const brandGlowColors = ["#c0e000", "#a0c000", "#10B981"];

const whyUs = [
  { icon: TrendingUp, title: "Proven Foundation, AI-First Focus", desc: "The experience of BinS Hub behind us, with a dedicated AI team focused on shipping agents that deliver measurable results from day one." },
  { icon: Layers, title: "End-to-End AI Under One Roof", desc: "Strategy, product, agents, data, and the team to run it. No handoffs, no gaps. Everything from ideation to production." },
  { icon: Zap, title: "AI-Native by Default", desc: "Built with AI, by people fluent in it. Modern from the ground up, and faster to ship than traditional approaches." },
  { icon: Target, title: "Human Centered", desc: "Measured by the impact technology has on real people, not just the technology itself. Every agent serves a human purpose." },
  { icon: Globe, title: "Three Countries, One Team", desc: "Engineers and partners across the UK, Oman, and Pakistan — delivering around the clock for clients in education, healthcare, government, and enterprise." },
  { icon: Shield, title: "Enterprise Grade Security", desc: "Every solution we build follows industry-standard security practices. Your data stays protected, your compliance stays intact." },
];

const ctaAudiences = [
  { icon: Building2, num: "01", title: "For Enterprises & Governments", desc: "Build, modernize, and scale AI with a partner who has actually shipped products, not just advised.", stat: "5-day live pilot", cta: "Talk to us", href: "mailto:info@binshub.com" },
  { icon: Rocket, num: "02", title: "For Founders & Startups", desc: "Grow with our AI agent solutions — automation, intelligence, and scalability from day one.", stat: "Agents from day one", cta: "Explore Solutions", href: "#agents" },
  { icon: Handshake, num: "03", title: "For Partners & Investors", desc: "Back a company with services strength and proven AI delivery across multiple industries.", stat: "24/7 operations", cta: "Get in Touch", href: "mailto:info@binshub.com" },
];

const techStack = ["n8n", "OpenAI", "LangChain", "Python", "TypeScript", "PostgreSQL", "Docker", "AWS", "GCP", "Slack", "Gmail", "Telegram"];

const agentChannels: Record<string, string[]> = {
  "Education AI Agents": ["WhatsApp", "Web Chat", "Email"],
  "Manufacturing AI Agents": ["Email", "Slack", "Dashboards"],
  "AI Healthcare": ["WhatsApp", "Web Chat", "SMS"],
  "Conversational Chatbots": ["WhatsApp", "Web Chat", "Email", "Social"],
  "Law & Legal Tech": ["Email", "Document Portal"],
  "E-Commerce & Sales AI": ["Email", "SMS", "WhatsApp"],
};

/* ═══════════ HELPERS ═══════════ */

function scrollTo(e: React.MouseEvent, href: string, opts?: { external?: boolean; onClose?: () => void }) {
  e.preventDefault();
  opts?.onClose?.();
  const isExternalUrl = href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") || href.startsWith("tel:");
  if (opts?.external || isExternalUrl) {
    window.open(href, "_blank", "noopener,noreferrer");
    return;
  }
  const el = document.querySelector<HTMLElement>(href);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - 80;
  window.scrollTo({ top: Math.max(y, 0), behavior: "smooth" });
  history.replaceState(null, "", href);
}

function parseJsonArray(val: string | undefined | null): string[] {
  if (!val) return [];
  try { return JSON.parse(val); } catch { return []; }
}

function getIcon(name: string): React.ComponentType<{ className?: string }> {
  return iconMap[name] || Brain;
}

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

/* ═══════════ WEBGL HELPERS ═══════════ */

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

/* ═══════════ COMPONENTS ═══════════ */

function MobileDropdown({ item, index, onNavigate }: { item: MenuItemData; index: number; onNavigate: (e: React.MouseEvent, href: string, external?: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--border-subtle)]">
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center justify-between py-3 text-sm text-[var(--text-secondary)] font-medium">
        <span>{item.label}</span>
        <button onClick={() => setOpen(!open)} className="p-1 text-[var(--text-faint)] hover:text-[#c0e000] transition-colors cursor-pointer">
          <svg className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
        </button>
      </motion.div>
      {open && (
        <div className="pl-4 pb-2 space-y-1">
          {item.children!.map((sub) => (
            <a key={sub.label} href={sub.href} onClick={(e) => onNavigate(e, sub.href, sub.external)} target={sub.external ? "_blank" : undefined} rel={sub.external ? "noopener noreferrer" : undefined} className="block py-2 text-sm text-[var(--text-muted)] hover:text-[#c0e000] transition-colors">
              {sub.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function Navbar({ siteSettings, menuItems }: { siteSettings: SiteSettings | null; menuItems: MenuItemData[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollY } = useScroll();
  const navBg = useTransform(scrollY, [0, 80], ["rgba(4,8,15,0)", "rgba(4,8,15,0.92)"]);
  const navBorder = useTransform(scrollY, [0, 80], ["rgba(160,192,0,0)", "rgba(160,192,0,0.12)"]);
  const logoScale = useTransform(scrollY, [0, 200], [1, 0.85]);

  const links = menuItems.length > 0 ? menuItems : [
    { label: "Home", href: "#hero", external: false },
    { label: "About", href: "#about", external: false },
    { label: "Services", href: "#services", external: false },
    { label: "AI Agents", href: "#agents", external: false },
    { label: "Process", href: "#process", external: false },
    { label: "Contact", href: "#contact", external: false },
  ];

  const handleNav = (e: React.MouseEvent, href: string, external?: boolean) => {
    scrollTo(e, href, { external, onClose: () => setMobileOpen(false) });
  };

  const siteName = siteSettings?.siteName ? (/^bins\s*ai$/i.test(siteSettings.siteName) ? "Bins" : siteSettings.siteName) : "Bins";
  const logoUrl = siteSettings?.logoUrl || "/images/bins-logo_ai.png";

  return (
    <motion.nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-2xl theme-nav" style={{ backgroundColor: navBg, borderBottom: `1px solid`, borderBottomColor: navBorder }}>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-8">
        <div className="flex items-center h-16 sm:h-[72px]">
          <motion.a href="#hero" onClick={(e) => handleNav(e, "#hero")} className="flex items-center gap-3 group whitespace-nowrap shrink-0" style={{ scale: logoScale }} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <div className="relative">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-lg shadow-black/20 ring-1 ring-white/10">
                <Image src={logoUrl} alt={siteName} width={28} height={28} className="relative z-10 object-contain" />
              </div>
              <div className="absolute -inset-1.5 rounded-xl bg-[#a0c000]/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </div>
            <div className="flex flex-col whitespace-nowrap shrink-0">
              <span className="font-display font-bold text-lg sm:text-xl leading-tight text-[var(--text-primary)] tracking-tight">{siteName}</span>
            </div>
          </motion.a>

          <div className="hidden lg:flex items-center flex-1 ml-8">
            <div className="flex items-center gap-1">
              {links.map((l) => (
                l.children && l.children.length > 0 ? (
                  <div key={l.label} className="relative group">
                    <span className="relative px-2 2xl:px-2.5 py-2 text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 text-[var(--text-muted)] hover:text-[#c0e000] transition-colors inline-flex items-center gap-1 cursor-pointer" style={{ paddingTop: "0.5rem", paddingBottom: "0.5rem" }}>
                      {l.label}
                      <svg className="w-3 h-3 opacity-50 transition-transform group-hover:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                    </span>
                    <div className="absolute top-full left-0 mt-1 min-w-[200px] theme-dropdown bg-[var(--surface-2)] border border-[#a0c000]/15 rounded-xl shadow-2xl shadow-black/20 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 py-2 z-50">
                      {l.children.map((sub) => (
                        <a key={sub.label} href={sub.href} onClick={(e) => handleNav(e, sub.href, sub.external)} target={sub.external ? "_blank" : undefined} rel={sub.external ? "noopener noreferrer" : undefined} className="block px-4 py-2 text-sm text-[var(--text-muted)] hover:text-[#c0e000] hover:bg-black/5 transition-colors whitespace-nowrap shrink-0">
                          {sub.label}
                        </a>
                      ))}
                    </div>
                  </div>
                ) : (
                  <motion.a key={l.href} href={l.href} onClick={(e) => handleNav(e, l.href, l.external)} target={l.external ? "_blank" : undefined} rel={l.external ? "noopener noreferrer" : undefined} className="relative px-2 2xl:px-2.5 py-2 text-[13px] 2xl:text-sm font-medium whitespace-nowrap shrink-0 text-[var(--text-muted)] hover:text-[#c0e000] transition-colors group inline-flex items-center gap-1" whileHover={{ y: -1 }}>
                    {l.label}
                    {l.external && <ExternalLink className="w-3 h-3 opacity-50" />}
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-[2px] bg-gradient-to-r from-[#a0c000] to-[#c0e000] group-hover:w-3/4 transition-all duration-300 rounded-full" />
                  </motion.a>
                )
              ))}
            </div>
            <div className="ml-auto flex items-center gap-1">
              <motion.a href="/admin" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="whitespace-nowrap shrink-0 px-2 py-2 text-[13px] text-[var(--text-muted)] hover:text-[#a0c000] border border-[var(--border-subtle)] hover:border-[#a0c000]/25 rounded-lg transition-colors inline-flex items-center gap-1.5">
                <Settings className="w-3 h-3" /> Admin
              </motion.a>
              <div className="h-5 w-px bg-[var(--border-subtle)]" aria-hidden="true" />
              <ThemeToggle />
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="ml-2">
                <Button asChild variant="outline" className="border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[#a0c000] hover:border-[#a0c000]/25 font-semibold text-sm px-5">
                  <a href="https://bins-crm.vercel.app/" target="_blank" rel="noopener noreferrer">Client Form</a>
                </Button>
              </motion.div>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="ml-2">
                <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold text-sm px-6 shadow-lg shadow-[#a0c000]/25 hover:shadow-[#a0c000]/40 transition-shadow">
                  <a href="#contact" onClick={(e) => handleNav(e, "#contact")}>Start a Project <ArrowRight className="ml-2 w-3.5 h-3.5" /></a>
                </Button>
              </motion.div>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3 lg:hidden">
            <ThemeToggle />
            <button type="button" aria-label="Toggle menu" aria-expanded={mobileOpen} className="text-[var(--text-primary)] p-2 -mr-2 active:scale-95 transition-transform cursor-pointer" onClick={() => setMobileOpen(!mobileOpen)}>
              <AnimatePresence mode="wait">{mobileOpen ? <X key="x" size={22} /> : <Menu key="m" size={22} />}</AnimatePresence>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>{mobileOpen && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="lg:hidden theme-mobile-nav backdrop-blur-2xl border-t border-[#a0c000]/8 overflow-hidden" style={{ backgroundColor: "var(--nav-bg)" }}>
          <div className="px-6 py-4 space-y-1">
            {links.map((l, i) => (
              l.children && l.children.length > 0 ? (
                <MobileDropdown key={l.label} item={l} index={i} onNavigate={handleNav} />
              ) : (
                <motion.a key={l.href} href={l.href} onClick={(e) => handleNav(e, l.href, l.external)} target={l.external ? "_blank" : undefined} rel={l.external ? "noopener noreferrer" : undefined} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="block py-3 text-sm text-[var(--text-secondary)] hover:text-[#c0e000] transition-colors border-b border-[var(--border-subtle)] font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0">{l.label}{l.external && <ExternalLink className="w-3 h-3 opacity-50" />}</motion.a>
              )
            ))}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="pt-4 space-y-2">
              <a href="/admin" className="block py-3 text-sm text-[var(--text-muted)] hover:text-[#c0e000] transition-colors border-b border-[var(--border-subtle)] font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0"><Settings className="w-4 h-4" /> Admin Portal</a>
              <Button asChild variant="outline" className="w-full border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[#a0c000] font-semibold text-sm whitespace-nowrap shrink-0"><a href="https://bins-crm.vercel.app/" target="_blank" rel="noopener noreferrer">Client Form</a></Button>
              <Button asChild className="w-full bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold text-sm whitespace-nowrap shrink-0"><a href="#contact" onClick={(e) => handleNav(e, "#contact")}>Start a Project</a></Button>
            </motion.div>
          </div>
        </motion.div>
      )}</AnimatePresence>
    </motion.nav>
  );
}

function HeroSection({ siteSettings, stats }: { siteSettings: SiteSettings | null; stats: StatData[] }) {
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

  const heroTitle = siteSettings?.heroTitle || "Building the Future of Intelligent Automation";
  const heroSubtitle = siteSettings?.heroSubtitle || "BinS AI is an AI innovation company powered by BinS Hub. We help organizations discover where AI creates value, then design, build, and scale intelligent agent systems that drive measurable business impact across education, manufacturing, healthcare, and enterprise.";
  const heroCta = siteSettings?.heroCta || "We don't just advise on AI. We build it, ship it, and scale it.";

  const titleWords = heroTitle.split(" ");
  const titleFirst = titleWords.length > 3 ? titleWords.slice(0, -2).join(" ") + " " : "";
  const titleAccent = titleWords.length > 3 ? titleWords.slice(-2).join(" ") : heroTitle;

  const ctaParts = heroCta.split(". ");
  const ctaFirst = ctaParts.length > 1 ? ctaParts[0] + ". " : heroCta;
  const ctaAccent = ctaParts.length > 1 ? ctaParts.slice(1).join(". ") : "";

  return (
    <section id="hero" className="relative min-h-screen flex flex-col overflow-hidden">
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
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--hero-overlay-from)] via-[var(--hero-overlay-via)] to-[var(--surface-0)]" />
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
          {titleFirst}<span className="gradient-text">{titleAccent}</span>
        </motion.h1>

        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.3 }} className="text-lg sm:text-xl text-[var(--text-muted)] max-w-3xl mx-auto mb-4 leading-relaxed px-2">
          {heroSubtitle}
        </motion.p>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.5 }} className="text-base text-[#c0e000]/90 font-semibold mb-10">
          {ctaFirst}{ctaAccent && <span className="text-[#a0c000] font-bold">{ctaAccent}</span>}
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.6 }} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <motion.div whileHover={{ scale: 1.06, boxShadow: "0 25px 50px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-9 py-4 text-base shadow-2xl shadow-[#a0c000]/25 transition-all">
              <a href="#contact">Start a Project <ArrowRight className="ml-2 w-4 h-4" /></a>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)]/50 hover:border-[#a0c000]/25 px-9 py-4 text-base group">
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

      <StaggerContainer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--surface-0)]/60 backdrop-blur-md">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-5">
          {stats.map((s, i) => {
            const Icon = getIcon(s.icon);
            return (
              <StaggerItem key={s.label} className={`relative text-center px-4 py-8 sm:py-9 ${i % 2 === 1 ? "border-l border-[var(--border-subtle)]" : ""} ${i > 0 ? "md:border-l md:border-[var(--border-subtle)]" : ""} ${i === 4 ? "col-span-2 md:col-span-1" : ""}`}>
                <div className="flex justify-center mb-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#a0c000]/15 to-[#10B981]/10 border border-[#a0c000]/15 flex items-center justify-center"><Icon className="w-4 h-4 text-[#c0e000]" /></div>
                </div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-1 text-glow"><CountUp target={s.value} /><span className="text-[#c0e000]">{s.suffix}</span></div>
                <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)] font-medium whitespace-nowrap">{s.label}</div>
                {s.sub && <div className="text-[9px] sm:text-[10px] tracking-[0.1em] text-[var(--text-faint)] whitespace-nowrap mt-1">{s.sub}</div>}
              </StaggerItem>
            );
          })}
        </div>
      </StaggerContainer>
    </section>
  );
}

function TrustedBySection({ trustedBy }: { trustedBy: TrustedByData[] }) {
  const names = trustedBy.map((t) => t.name);
  return (
    <section className="py-10 border-y border-[var(--border-subtle)] bg-[var(--surface-1)]/50">
      <div className="max-w-7xl mx-auto px-4">
        <FadeIn><p className="text-center text-[10px] text-[var(--text-faint)] uppercase tracking-[0.2em] mb-8">Trusted by teams across education &middot; government &middot; healthcare &middot; enterprise</p></FadeIn>
        <div className="overflow-hidden relative">
          <div className="absolute left-0 top-0 bottom-0 w-32 theme-fade-left bg-gradient-to-r from-[var(--surface-1)] to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-32 theme-fade-right bg-gradient-to-l from-[var(--surface-1)] to-transparent z-10" />
          <div className="flex items-center gap-16 animate-marquee whitespace-nowrap">
            {[...names, ...names].map((name, i) => (<span key={i} className="text-[var(--text-faint)]/60 text-sm font-medium flex items-center gap-2"><Building2 className="w-3.5 h-3.5" /> {name}</span>))}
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
            <p className="text-[var(--text-muted)] leading-relaxed mb-6 ">Our mission is not to replace humans. It&apos;s to empower them. We started by solving real-world problems with code over 23 years ago. Today, we build intelligent products and human-centered platforms that drive measurable impact across industries spanning Oman, Pakistan, the United Kingdom, and beyond.</p>
            <p className="text-[var(--text-muted)] leading-relaxed mb-8 ">BinS Hub has grown from a traditional IT services company into an AI innovation partner. BinS AI is our dedicated effort to design, build, and ship intelligent automation for education, manufacturing, healthcare, government, and enterprise clients across the UK, Oman, and Pakistan.</p>
            <StaggerContainer className="grid grid-cols-2 gap-4">
              {["Strategy, agents, data, and the team to run it", "Built with AI, by people fluent in it", "No handoffs, no gaps — end to end", "Measured by impact on real people"].map((text) => (
                <StaggerItem key={text} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#a0c000] mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-[var(--text-secondary)] ">{text}</span>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </FadeIn>

          <FadeIn direction="right" delay={0.2}>
            <div className="gradient-border rounded-2xl">
              <div className="bg-[var(--surface-2)] rounded-2xl p-8 sm:p-10 relative overflow-hidden">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#a0c000]/5 rounded-full blur-[60px]" />
                <div className="text-center mb-8 relative">
                  <p className="text-[#a0c000] text-sm font-semibold mb-3 uppercase tracking-wider">Our Philosophy</p>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">Human Intelligence + Artificial Intelligence</h3>
                  <p className="text-2xl font-display font-bold gradient-text mt-2">= Potential Amplified</p>
                </div>
                <div className="space-y-4 relative">
                  {[
                    { icon: Lightbulb, label: "The Studio", desc: "We build AI solutions for you — discover, design, build, and scale intelligent agents and systems tailored to your business." },
                    { icon: Network, label: "The Ecosystem", desc: "We build AI products of our own — proprietary platforms across learning, automation, and growth that prove our capability." },
                  ].map((item) => (
                    <motion.div key={item.label} whileHover={{ x: 4, borderColor: "rgba(160,192,0,0.25)" }} className="flex items-start gap-4 p-4 rounded-xl bg-[var(--surface-3)]/40 border border-[var(--border-subtle)] transition-all cursor-default">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center flex-shrink-0"><item.icon className="w-5 h-5 text-[#c0e000]" /></div>
                      <div><h4 className="font-display font-semibold text-sm mb-1 text-[var(--text-primary)]">{item.label}</h4><p className="text-xs text-[var(--text-muted)] leading-relaxed ">{item.desc}</p></div>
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

interface ParsedService {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  fullDesc: string;
  imageUrl: string;
  features: string[];
  deliverables: string[];
}

function ServiceDetailPopup({ service, open, onClose }: { service: ParsedService | null; open: boolean; onClose: () => void }) {
  if (!service) return null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 agent-dialog-overlay" onClick={onClose}>
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="relative bg-[var(--surface-2)] border border-[#a0c000]/15 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-black/30" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#a0c000] via-[#c0e000] to-[#7a9a00] rounded-t-2xl" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/10"><service.icon className="w-6 h-6 text-[#c0e000]" /></div>
                  <div><h3 className="font-display font-bold text-xl text-[var(--text-primary)]">{service.title}</h3><p className="text-xs text-[#a0c000] font-medium mt-0.5">Service Detail</p></div>
                </div>
                <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="w-8 h-8 rounded-lg bg-[var(--surface-3)]/50 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)] transition-colors"><X size={16} /></motion.button>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">{service.fullDesc}</p>
              <div className="mb-6">
                <h4 className="font-display font-semibold text-sm text-[var(--text-primary)] mb-3 flex items-center gap-2"><Zap className="w-4 h-4 text-[#a0c000]" /> Key Capabilities</h4>
                <div className="grid sm:grid-cols-2 gap-2">{service.features.map((f) => (
                  <div key={f} className="flex items-start gap-2 text-sm text-[var(--text-muted)]"><div className="w-1.5 h-1.5 rounded-full bg-[#a0c000] mt-1.5 flex-shrink-0" />{f}</div>
                ))}</div>
              </div>
              <div className="mb-6">
                <h4 className="font-display font-semibold text-sm text-[var(--text-primary)] mb-3 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#a0c000]" /> What You Get</h4>
                <div className="grid sm:grid-cols-2 gap-2">{service.deliverables.map((d) => (
                  <div key={d} className="flex items-start gap-2 text-sm text-[var(--text-muted)]"><div className="w-1.5 h-1.5 rounded-full bg-[#c0e000] mt-1.5 flex-shrink-0" />{d}</div>
                ))}</div>
              </div>
              <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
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

function ServicesSection({ services }: { services: ServiceData[] }) {
  const [selectedService, setSelectedService] = useState<ParsedService | null>(null);

  const parsedServices: ParsedService[] = services.map((s) => ({
    icon: getIcon(s.icon),
    title: s.title,
    description: s.description,
    fullDesc: s.fullDesc,
    imageUrl: s.imageUrl,
    features: parseJsonArray(s.features),
    deliverables: parseJsonArray(s.deliverables),
  }));

  return (
    <section id="services" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">What We Do</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Your AI partner, <span className="gradient-text">end to end.</span></h2>
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto">From the first question, &ldquo;where does AI even help us?&rdquo;, to a shipped product and the team that runs it. Every engagement is tailored to your reality, not a template.</p>
        </FadeIn>
        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {parsedServices.map((s) => (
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
                  <div className="absolute inset-0 z-0"><Image src={s.imageUrl} alt={s.title} fill className="object-cover" /></div>
                  <CardContent className="relative z-10 p-6 sm:p-7 flex flex-col h-full min-h-[280px] justify-end">
                    <div className="mb-4">
                      <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className="w-12 h-12 rounded-xl bg-[#a0c000]/10 backdrop-blur-md border border-[#a0c000]/15 flex items-center justify-center mb-4 transition-all">
                        <s.icon className="w-6 h-6 text-[#c0e000]" />
                      </motion.div>
                      <h3 className="font-display font-bold text-lg mb-2 text-[var(--text-primary)] group-hover:text-[#c0e000] transition-colors">{s.title}</h3>
                      <p className="text-sm text-[var(--text-muted)] leading-relaxed line-clamp-3">{s.description}</p>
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

interface ParsedAgent {
  name: string;
  shortDesc: string;
  fullDesc: string;
  features: string[];
  tech: string[];
  isBuilt: boolean;
}

function AgentDetailPopup({ agent, open, onClose }: { agent: ParsedAgent | null; open: boolean; onClose: () => void }) {
  if (!agent) return null;
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] flex items-center justify-center p-4 agent-dialog-overlay" onClick={onClose}>
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 300 }} className="relative bg-[var(--surface-2)] border border-[#a0c000]/15 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-black/30" onClick={(e) => e.stopPropagation()}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#a0c000] via-[#c0e000] to-[#7a9a00] rounded-t-2xl" />
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#a0c000]/15 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/10"><Bot className="w-6 h-6 text-[#c0e000]" /></div>
                  <div><h3 className="font-display font-bold text-xl text-[var(--text-primary)]">{agent.name}</h3><p className="text-xs text-[#a0c000] font-medium mt-0.5">AI Agent</p></div>
                </div>
                <motion.button whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }} onClick={onClose} className="w-8 h-8 rounded-lg bg-[var(--surface-3)]/50 flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)] transition-colors"><X size={16} /></motion.button>
              </div>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {agent.isBuilt ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-2 py-1 rounded">Built &amp; available now</span>
                ) : (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#c0e000] bg-[#a0c000]/10 border border-[#a0c000]/25 px-2 py-1 rounded">Ready to deploy · live pilot in 5 days</span>
                )}
                <span className="text-[10px] text-[var(--text-muted)]">24/7 · human-reviewed</span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">{agent.fullDesc}</p>
              {agent.features.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-display font-semibold text-sm text-[var(--text-primary)] mb-3 flex items-center gap-2"><Settings className="w-4 h-4 text-[#a0c000]" /> Key Capabilities</h4>
                  <div className="grid sm:grid-cols-2 gap-2">{agent.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-sm text-[var(--text-muted)]"><div className="w-1.5 h-1.5 rounded-full bg-[#a0c000]" />{f}</div>
                  ))}</div>
                </div>
              )}
              {agent.tech.length > 0 && (
                <div>
                  <h4 className="font-display font-semibold text-sm text-[var(--text-primary)] mb-3 flex items-center gap-2"><Database className="w-4 h-4 text-[#a0c000]" /> Technology Stack</h4>
                  <div className="flex flex-wrap gap-2">{agent.tech.map((t) => (<Badge key={t} className="bg-[#a0c000]/8 text-[#c0e000] border border-[#a0c000]/15 text-xs">{t}</Badge>))}</div>
                </div>
              )}
              <div className="mt-6 pt-4 border-t border-[var(--border-subtle)]">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button asChild className="w-full bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold shadow-lg shadow-[#a0c000]/20">
                    <a href="#contact" onClick={onClose}>Discuss This Agent <ArrowRight className="ml-2 w-4 h-4" /></a>
                  </Button>
                </motion.div>
                <div className="mt-3 text-center">
                  <a href="#contact" onClick={onClose} className="text-xs text-[var(--text-muted)] hover:text-[#c0e000] transition-colors">Prefer to talk first? Book a free automation audit &rarr;</a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AgentsSection({ agentCategories }: { agentCategories: AgentCategoryData[] }) {
  const [activeCategory, setActiveCategory] = useState(0);
  const [selectedAgent, setSelectedAgent] = useState<ParsedAgent | null>(null);

  const parsedCategories = agentCategories.map((cat) => ({
    ...cat,
    Icon: getIcon(cat.icon),
    agents: cat.agents.map((a) => ({
      ...a,
      features: parseJsonArray(a.features),
      tech: parseJsonArray(a.tech),
    })),
  }));

  const active = parsedCategories[activeCategory] || parsedCategories[0];
  if (!active) return null;

  const allAgents = parsedCategories.flatMap((c) => c.agents);
  const builtCount = allAgents.filter((a) => a.isBuilt).length;
  const readyCount = allAgents.length - builtCount;
  const builtInCat = (cat: typeof parsedCategories[0]) => cat.agents.filter((a) => a.isBuilt).length;

  return (
    <section id="agents" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 dot-grid opacity-40" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">AI Agent Portfolio</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Agent portfolio — <span className="gradient-text">built, shipped, running.</span></h2>
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto ">A practical portfolio of the agents we build and deploy. Our proven builds run today; the rest of the library ships as a live pilot in 5 days. Every deployment is 24/7 and human-reviewed.</p>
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
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mb-3">Lead Generation Chatbot <span className="text-[#a0c000] text-base font-semibold">— our flagship build</span></h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed mb-5">The agent that starts conversations, qualifies visitors, captures leads, and follows up automatically on WhatsApp and email — with every reply human-reviewed. This is the same pattern we run for our own lead capture and deploy for clients.</p>
                <ul className="space-y-2 mb-6">
                  {["Engages visitors within seconds of arrival", "Qualifies leads and captures contact details", "Automated WhatsApp & email follow-up sequences", "24/7 operation with human review on every reply"].map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-[var(--text-secondary)]"><div className="w-1.5 h-1.5 rounded-full bg-[#10B981] mt-1.5 flex-shrink-0" />{f}</li>
                  ))}
                </ul>
                <div className="flex flex-col sm:flex-row gap-3">
                  <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold shadow-lg shadow-[#a0c000]/20">
                    <a href="#contact">Deploy This Agent <ArrowRight className="ml-2 w-4 h-4" /></a>
                  </Button>
                  <Button asChild variant="outline" className="border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)]/50 hover:border-[#a0c000]/25">
                    <a href="#contact">Book a Free Automation Audit</a>
                  </Button>
                </div>
              </div>
              <div className="relative">
                <div className="absolute -inset-6 rounded-3xl bg-[#10B981]/5 blur-2xl" aria-hidden="true" />
                <div className="relative rounded-2xl border border-[#a0c000]/15 bg-[var(--surface-2)] p-4 max-w-sm mx-auto shadow-xl shadow-black/20">
                  <div className="flex items-center gap-2 pb-3 mb-3 border-b border-[var(--border-subtle)]">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#a0c000] to-[#7a9a00] flex items-center justify-center flex-shrink-0"><Bot className="w-4 h-4 text-[#04080f]" /></div>
                    <div><p className="text-xs font-semibold text-[var(--text-primary)]">BinS AI Agent</p><p className="text-[10px] text-[#10B981] flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />online</p></div>
                  </div>
                  <div className="space-y-2">
                    <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-[var(--surface-3)] px-3 py-2 text-xs text-[var(--text-secondary)]">Hi, we lose a lot of leads on WhatsApp. Can AI help?</div>
                    <div className="max-w-[85%] rounded-xl rounded-bl-sm bg-[var(--surface-2)] border border-[#a0c000]/20 px-3 py-2 text-xs text-[var(--text-secondary)]">Absolutely — a lead follow-up agent can qualify, reply, and book demos for you 24/7.</div>
                    <div className="ml-auto max-w-[85%] rounded-xl rounded-br-sm bg-[var(--surface-3)] px-3 py-2 text-xs text-[var(--text-secondary)]">How fast can it go live?</div>
                    <div className="max-w-[85%] rounded-xl rounded-bl-sm bg-[var(--surface-2)] border border-[#a0c000]/20 px-3 py-2 text-xs text-[var(--text-secondary)]">A live pilot in 5 days — human-reviewed end to end. Want a free audit of your workflow?</div>
                    <div className="max-w-[45%] rounded-xl rounded-bl-sm bg-[var(--surface-2)] border border-[#a0c000]/20 px-3 py-2.5 flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-faint)] animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-faint)] animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-faint)] animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
                <p className="text-center text-[10px] text-[var(--text-faint)] mt-3">Sample conversation flow — wired to your WhatsApp within 5 days</p>
              </div>
            </div>
          </BorderGlow>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="mb-10 overflow-x-auto whitespace-nowrap px-1 pb-1 no-scrollbar">
            <div className="flex flex-nowrap justify-center gap-2 w-max min-w-full mx-auto">
              {parsedCategories.map((cat, i) => (
                <motion.button key={i} onClick={() => setActiveCategory(i)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-300 cursor-pointer flex-shrink-0 ${activeCategory === i ? `bg-gradient-to-r ${cat.gradient} text-[#04080f] shadow-lg shadow-[#a0c000]/20` : "bg-[var(--surface-3)]/40 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)] border border-[var(--border-subtle)]"}`}>
                  <cat.Icon className="w-4 h-4" /><span className="hidden sm:inline">{cat.title}</span>
                </motion.button>
              ))}
            </div>
          </div>
        </FadeIn>

        <div className="grid lg:grid-cols-5 gap-8 items-start">
          <div className="lg:col-span-2">
            <div key={activeCategory} className="sticky top-28 tab-in">
              <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.4 }} className="relative rounded-2xl overflow-hidden mb-5 group">
                  <Image src={active.imageUrl} alt={active.title} width={600} height={500} className="w-full h-64 sm:h-72 lg:h-80 object-cover transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a1120] via-[#0a1120]/40 to-transparent" />
                  <div className="absolute top-4 right-4">
                    <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }} className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${active.gradient} flex items-center justify-center shadow-2xl shadow-[#a0c000]/20`}><active.Icon className="w-7 h-7 text-[#04080f]" /></motion.div>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4">
                    <Badge className="bg-[var(--surface-0)]/60 backdrop-blur text-[#c0e000] text-xs border border-[#a0c000]/20 mb-2">{active.tag}</Badge>
                    <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">{active.title}</h3>
                  </div>
                </motion.div>
                <p className="text-[var(--text-muted)] leading-relaxed text-sm">{active.description}</p>
                <div className="mt-4 flex flex-col gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[#a0c000]">
                    <span className="w-2 h-2 rounded-full bg-[#a0c000] animate-pulse" />
                    {active.agents.length} agents in this portfolio
                  </div>
                  <div className="flex items-center gap-2 text-[var(--text-muted)]">
                    {builtInCat(active)} built &amp; running · {active.agents.length - builtInCat(active)} ready in 5 days
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {(agentChannels[active.title] || []).map((ch) => (
                      <span key={ch} className="text-[9px] text-[var(--text-faint)] border border-[var(--border-subtle)] bg-[var(--surface-3)]/30 px-1.5 py-0.5 rounded">{ch}</span>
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
                              {agent.isBuilt ? (
                                <span className="text-[9px] font-semibold uppercase tracking-wider text-[#10B981] bg-[#10B981]/10 border border-[#10B981]/20 px-1.5 py-0.5 rounded">Built</span>
                              ) : (
                                <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-muted)] bg-[var(--surface-3)]/40 border border-[var(--border-subtle)] px-1.5 py-0.5 rounded">Ready · 5 days</span>
                              )}
                            </div>
                          </div>
                          <Eye className="w-4 h-4 text-slate-600 group-hover:text-[#a0c000] transition-colors flex-shrink-0 mt-1" />
                        </div>
                        <p className="text-xs text-[var(--text-faint)] leading-relaxed flex-1">{agent.shortDesc}</p>
                        <div className="mt-3 pt-3 border-t border-[var(--border-subtle)]">
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            {(agentChannels[active.title] || []).slice(0, 3).map((ch) => (
                              <span key={ch} className="text-[9px] text-[var(--text-faint)] border border-[var(--border-subtle)] bg-[var(--surface-3)]/30 px-1.5 py-0.5 rounded">{ch}</span>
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

function ProcessSection({ processSteps }: { processSteps: ProcessStepData[] }) {
  return (
    <section id="process" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">How We Work</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">From &ldquo;where does AI even fit?&rdquo; <span className="gradient-text">to a team that owns it.</span></h2>
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto ">Most organizations can&apos;t yet see where AI changes their business. We start exactly there, and stay until your people can run it themselves.</p>
        </FadeIn>
        <div className="relative">
          <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {processSteps.map((step) => {
              const Icon = getIcon(step.icon);
              return (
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
                      <div className="absolute -top-1 right-3 text-6xl font-display font-bold text-[var(--text-primary)]/[0.04] group-hover:text-[#a0c000]/10 transition-colors">{step.num}</div>
                      <div className="flex items-center gap-3 mb-4">
                        <motion.div whileHover={{ rotate: 5, scale: 1.1 }} className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center border border-[#a0c000]/8"><Icon className="w-5 h-5 text-[#c0e000]" /></motion.div>
                        <Badge className="bg-[#a0c000]/8 text-[#c0e000] text-[10px] border border-[#a0c000]/15">Phase {step.num}</Badge>
                      </div>
                      <h3 className="font-display font-bold text-base mb-2 text-[var(--text-primary)]">{step.title}</h3>
                      <p className="text-xs text-[var(--text-muted)] leading-relaxed">{step.description}</p>
                    </CardContent>
                  </BorderGlow>
                </StaggerItem>
              );
            })}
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
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto ">The way AI gets built has changed. We don&apos;t staff traditional headcount. We deploy AI-fluent people and trained AI agents, working side by side for maximum efficiency.</p>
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
                  <h3 className="font-display font-bold text-lg mb-3 text-[var(--text-primary)] text-center">{item.title}</h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed text-center flex-1">{item.desc}</p>
                  <div className="mt-5 pt-3 border-t border-[var(--border-subtle)] text-center">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">{item.tagline}</span>
                  </div>
                </CardContent>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>
        <FadeIn delay={0.3} className="mt-10 text-center">
          <p className="text-[10px] text-[var(--text-faint)] uppercase tracking-[0.2em] mb-4">Built with industry-leading tools · integrates with your stack</p>
          <div className="flex flex-wrap justify-center gap-3">
            {techStack.map((t) => (<motion.div key={t} whileHover={{ scale: 1.1, y: -2 }}><Badge variant="outline" className="border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--surface-3)]/30 px-4 py-1.5 text-xs hover:border-[#a0c000]/25 hover:text-[#c0e000] transition-colors cursor-default">{t}</Badge></motion.div>))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function TestimonialsSection({ trustedBy }: { trustedBy: TrustedByData[] }) {
  const names = trustedBy.map((t) => t.name);
  return (
    <section id="testimonials" className="py-14 sm:py-20 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.01] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">Client Stories</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">What it&apos;s like to <span className="gradient-text">work with us.</span></h2>
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto">We&apos;re building our AI track record one pilot at a time. Here&apos;s what every partner can expect from us — before the first result, during the build, and long after launch.</p>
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
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed flex-1">{c.desc}</p>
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
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] mb-2">Be among our first AI pilot partners.</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">Priority build slots and launch pricing for the first businesses to run an AI agent with us. Your feedback shapes the product — your success becomes our first case study.</p>
              </div>
              <div className="flex flex-col sm:flex-row md:justify-end gap-3">
                <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"><a href="#contact">Start a Pilot <ArrowRight className="ml-2 w-4 h-4" /></a></Button>
                <Button asChild variant="outline" className="border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)]/50"><a href="#contact">Book a Free Audit</a></Button>
              </div>
            </div>
          </div>
        </FadeIn>

        <FadeIn delay={0.3} className="text-center">
          <p className="text-[10px] text-[var(--text-faint)] uppercase tracking-[0.2em] mb-4">Built alongside</p>
          <div className="flex flex-wrap justify-center gap-3">
            {names.map((t) => (
              <span key={t} className="text-sm text-[var(--text-muted)] bg-[var(--surface-3)]/40 border border-[var(--border-subtle)] px-4 py-2 rounded-full flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#a0c000]/60" />{t}</span>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

function DownloadsSection({ downloads }: { downloads: DownloadData[] }) {
  if (downloads.length === 0) return null;
  return (
    <section id="downloads" className="py-14 sm:py-20 relative overflow-hidden scroll-mt-24">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#a0c000]/[0.015] to-transparent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <FadeIn className="text-center mb-10">
          <Badge className="mb-4 border-[#a0c000]/25 text-[#c0e000] bg-[#a0c000]/5 px-3 py-1 text-xs tracking-wider uppercase">Downloads</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-bold mb-4">Resources & <span className="gradient-text">Documents</span></h2>
          <p className="text-[var(--text-muted)] max-w-2xl mx-auto">Download our documents, guides, and resources.</p>
        </FadeIn>
        <StaggerContainer className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {downloads.map((d) => (
            <StaggerItem key={d.id}>
              <BorderGlow
                className="card-hover h-full group rounded-xl"
                colors={brandGlowColors}
                backgroundColor="#0a1120"
                borderRadius={16}
                glowColor="85 80 42"
                edgeSensitivity={30}
                glowRadius={12}
                glowIntensity={1}
                coneSpread={25}
              >
                <div className="p-5 flex flex-col h-full">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#a0c000]/12 to-[#c0e000]/5 flex items-center justify-center flex-shrink-0 border border-[#a0c000]/8">
                      <Database className="w-5 h-5 text-[#c0e000]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-display font-semibold text-sm text-[var(--text-primary)] group-hover:text-[#c0e000] transition-colors">{d.title}</h4>
                      {d.description && <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">{d.description}</p>}
                    </div>
                  </div>
                  <div className="mt-auto pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
                      <span>{d.fileType.toUpperCase()}</span>
                      <span>·</span>
                      <span>{d.fileSize}</span>
                    </div>
                    <a
                      href={`/api/downloads/${d.id}/file`}
                      className="inline-flex items-center gap-1 text-xs text-[#a0c000] hover:text-[#c0e000] font-medium transition-colors"
                    >
                      <ArrowUpRight className="w-3 h-3" /> Download
                    </a>
                  </div>
                </div>
              </BorderGlow>
            </StaggerItem>
          ))}
        </StaggerContainer>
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
                      <div><h3 className="font-display font-bold text-sm mb-1 text-[var(--text-primary)]">{item.title}</h3><p className="text-xs text-[var(--text-muted)] leading-relaxed ">{item.desc}</p></div>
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
          <p className="text-lg text-[var(--text-muted)] max-w-2xl mx-auto mb-10 leading-relaxed ">Whether you&apos;re an enterprise, a startup, or a government organization — let&apos;s build your part of the future with intelligent AI agents that deliver measurable business impact.</p>
        </FadeIn>
        <FadeIn delay={0.2} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
          <motion.div whileHover={{ scale: 1.06, boxShadow: "0 25px 50px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.95 }}>
            <Button asChild size="lg" className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-8 py-3.5 text-base shadow-2xl shadow-[#a0c000]/25"><a href="mailto:info@binshub.com"><Mail className="mr-2 w-4 h-4" /> Email Us</a></Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild variant="outline" size="lg" className="border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-3)]/50 hover:border-[#a0c000]/25 px-8 py-3.5 text-base"><a href="tel:+96895371076"><Phone className="mr-2 w-4 h-4" /> +968 953 71076</a></Button>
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
                    <span className="font-display text-[11px] text-[var(--text-faint)] tracking-[0.2em]">{item.num}</span>
                  </div>
                  <h3 className="font-display font-bold text-sm mb-2 text-[var(--text-primary)]">{item.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-4 flex-1">{item.desc}</p>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#10B981] mb-3"><Zap className="w-3 h-3" />{item.stat}</div>
                  <a href={item.href} onClick={(e) => item.href.startsWith("#") && scrollTo(e, item.href)} className="text-xs text-[#a0c000] font-medium flex items-center gap-1 group-hover:gap-2 transition-all">{item.cta} <ChevronRight className="w-3 h-3" /></a>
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
        <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} whileHover={{ scale: 1.1, boxShadow: "0 10px 30px rgba(160,192,0,0.3)" }} whileTap={{ scale: 0.9 }} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-[164px] right-6 z-50 w-12 h-12 rounded-full bg-gradient-to-br from-[#a0c000] to-[#7a9a00] text-[#04080f] flex items-center justify-center shadow-2xl shadow-[#a0c000]/30 gotop-bounce">
        <ArrowUp className="w-5 h-5" />
      </motion.button>
      )}
    </AnimatePresence>
  );
}

function Footer({ siteSettings, offices, footerLinks }: { siteSettings: SiteSettings | null; offices: OfficeData[]; footerLinks: FooterLinkData[] }) {
  const siteName = siteSettings?.siteName || "BinS AI";
  const siteTagline = siteSettings?.siteTagline || "by BinS Hub";
  const logoUrl = siteSettings?.logoUrl || "/images/bins-logo_ai.png";
  const email = siteSettings?.email || "info@binshub.com";
  const phone = siteSettings?.phone || "+968 953 71076";
  const linkedinUrl = siteSettings?.linkedinUrl || "https://www.linkedin.com/company/binshub";
  const instagramUrl = siteSettings?.instagramUrl || "https://www.instagram.com/binshub";
  const whatsappNumber = siteSettings?.whatsappNumber || "96895371076";

  const solutionLinks = footerLinks.filter((l) => l.group === "solutions");
  const companyLinks = footerLinks.filter((l) => l.group === "company");

  const defaultSolutions = [
    { label: "Education AI", href: "#agents", external: false },
    { label: "Manufacturing AI", href: "#agents", external: false },
    { label: "Healthcare AI", href: "#agents", external: false },
    { label: "Conversational AI", href: "#agents", external: false },
    { label: "Legal Tech AI", href: "#agents", external: false },
    { label: "E-Commerce AI", href: "#agents", external: false },
  ];

  const defaultCompany = [
    { label: "About BinS AI", href: "#about", external: false },
    { label: "Our Services", href: "#services", external: false },
    { label: "How We Work", href: "#process", external: false },
    { label: "Client Stories", href: "#testimonials", external: false },
    { label: "Contact Us", href: "#contact", external: false },
    { label: "BinS Hub", href: "https://binshub.com", external: true },
  ];

  const defaultOffices = [
    { city: "United Kingdom", address: "2 Fairfax House, 201 Hornsey Road, London, N7 6RA", phone: "+447 8541 35407" },
    { city: "Oman", address: "Salalah, Sultanate of Oman", phone: "+968 953 71076" },
    { city: "Pakistan", address: "Rawalpindi, Pakistan", phone: "+92 317 317 6789" },
  ];

  const displaySolutions = solutionLinks.length > 0 ? solutionLinks : defaultSolutions;
  const displayCompany = companyLinks.length > 0 ? companyLinks : defaultCompany;
  const displayOffices = offices.length > 0 ? offices : defaultOffices;

  return (
    <footer className="relative border-t border-[var(--border-subtle)]">
      <div className="h-px bg-gradient-to-r from-transparent via-[#a0c000]/25 to-transparent" />
      <div className="theme-footer-strip bg-gradient-to-r from-[#a0c000]/8 via-[#a0c000]/4 to-[#a0c000]/8 border-b border-[#a0c000]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="relative flex h-2.5 w-2.5 mt-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#10B981]" />
            </span>
            <div>
              <h4 className="font-display font-bold text-[var(--text-primary)] text-lg">Ready to build with AI?</h4>
              <p className="text-sm text-[var(--text-muted)] mt-1">Let&apos;s discuss how intelligent agents can transform your organization.</p>
            </div>
          </div>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button asChild className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold px-8 shadow-lg shadow-[#a0c000]/20"><a href={`mailto:${email}`}>Get in Touch <ArrowRight className="ml-2 w-4 h-4" /></a></Button>
          </motion.div>
        </div>
      </div>

      <div className="theme-footer-main" style={{ backgroundColor: "var(--footer-bg)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center overflow-hidden shadow-lg shadow-black/20 ring-1 ring-white/10"><Image src={logoUrl} alt={siteName} width={40} height={40} /></div>
                <div><span className="font-display font-bold text-lg text-[var(--text-primary)]">{siteName}</span><p className="text-[10px] text-[#a0c000] tracking-[0.15em] uppercase">{siteTagline}</p></div>
              </div>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed mb-5 ">Building intelligent ecosystems that empower individuals, transform organizations, and shape tomorrow. A division of BinS Hub — engineering AI agents from the UK, Oman, and Pakistan.</p>
              <div className="flex flex-wrap gap-2 mb-6">
                {["AI Agents", "Automation", "24/7 Ops", "Human-Reviewed"].map((chip) => (
                  <span key={chip} className="text-[10px] text-[#a0c000] bg-[#a0c000]/5 border border-[#a0c000]/15 rounded-full px-3 py-1">{chip}</span>
                ))}
              </div>
              <div className="flex flex-col gap-2.5 mb-6">
                <a href={`mailto:${email}`} className="flex items-center gap-2 text-xs text-[var(--text-muted)] hover:text-[#c0e000] transition-colors"><Mail className="w-3.5 h-3.5" />{email}</a>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-xs text-[var(--text-muted)] hover:text-[#c0e000] transition-colors"><Phone className="w-3.5 h-3.5" />{phone}</a>
              </div>
              <div className="flex gap-2.5">
                {[
                  { icon: Linkedin, href: linkedinUrl, label: "LinkedIn" },
                  { icon: Instagram, href: instagramUrl, label: "Instagram" },
                  { icon: Mail, href: `mailto:${email}`, label: "Email" },
                  { icon: MessageSquare, href: `https://wa.me/${whatsappNumber}`, label: "WhatsApp" },
                ].map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="theme-social-btn w-9 h-9 rounded-lg bg-[var(--surface-3)]/30 border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] hover:text-[#c0e000] hover:border-[#a0c000]/25 hover:bg-[#a0c000]/5 transition-all"><s.icon className="w-4 h-4" /></a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-xs text-[var(--text-primary)] uppercase tracking-wider mb-5 flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 text-[#a0c000]" />AI Solutions</h4>
              <ul className="space-y-3">{displaySolutions.map((item) => (
                <li key={item.label}>
                  <a href={item.href} {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-sm text-[var(--text-muted)] hover:text-[#c0e000] transition-colors flex items-center gap-1.5 group">
                    <span className="w-1 h-1 rounded-full bg-[#a0c000]/40 group-hover:bg-[#a0c000] transition-colors" />{item.label}
                  </a>
                </li>
              ))}</ul>
            </div>

            <div className="lg:col-span-2">
              <h4 className="font-display font-bold text-xs text-[var(--text-primary)] uppercase tracking-wider mb-5 flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-[#a0c000]" />Company</h4>
              <ul className="space-y-3">{displayCompany.map((item) => (
                <li key={item.label}>
                  <a href={item.href} {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-sm text-[var(--text-muted)] hover:text-[#c0e000] transition-colors flex items-center gap-1.5 group">
                    <span className="w-1 h-1 rounded-full bg-[#a0c000]/40 group-hover:bg-[#a0c000] transition-colors" />{item.label}
                  </a>
                </li>
              ))}</ul>
            </div>

            <div className="lg:col-span-4">
              <h4 className="font-display font-bold text-xs text-[var(--text-primary)] uppercase tracking-wider mb-5 flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#a0c000]" />Global Offices</h4>
              <div className="grid grid-cols-1 gap-4">
                {displayOffices.map((o) => (
                  <div key={o.city} className="theme-office-card p-3.5 rounded-lg bg-[var(--surface-3)]/30 border border-[var(--border-subtle)] hover:border-[#a0c000]/15 hover:bg-[#a0c000]/[0.03] transition-all">
                    <div className="flex items-center gap-2 mb-1">
                      <MapPin className="w-3 h-3 text-[#a0c000]/60" />
                      <p className="text-xs font-bold text-[#c0e000]">{o.city}</p>
                    </div>
                    <p className="text-[11px] text-[var(--text-faint)] leading-relaxed mb-1">{o.address}</p>
                    <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="text-[11px] text-[var(--text-muted)] hover:text-[#c0e000] transition-colors flex items-center gap-1.5"><Phone className="w-2.5 h-2.5" />{o.phone}</a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="theme-footer-bottom border-t border-[var(--border-subtle)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-[11px] text-[var(--text-faint)]">&copy; {new Date().getFullYear()} {siteName} — A division of BinS Hub. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <a href="https://binshub.com" target="_blank" rel="noopener noreferrer" className="text-[11px] text-[var(--text-faint)] hover:text-[#c0e000] transition-colors flex items-center gap-1">binshub.com <ExternalLink className="w-3 h-3" /></a>
              <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top" className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-3)]/30 flex items-center justify-center text-[var(--text-muted)] hover:text-[#c0e000] hover:border-[#a0c000]/25 hover:bg-[#a0c000]/5 transition-all"><ArrowUp className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════ MAIN COMPONENT ═══════════ */

export default function Website({ siteSettings, stats, services, agentCategories, processSteps, trustedBy, offices, footerLinks, menuItems, downloads }: WebsiteProps) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar siteSettings={siteSettings} menuItems={menuItems} />
      <main className="flex-1">
        <HeroSection siteSettings={siteSettings} stats={stats} />
        <TrustedBySection trustedBy={trustedBy} />
        <AboutSection />
        <ServicesSection services={services} />
        <AgentsSection agentCategories={agentCategories} />
        <ProcessSection processSteps={processSteps} />
        <DeliveryModelSection />
        <TestimonialsSection trustedBy={trustedBy} />
        <DownloadsSection downloads={downloads} />
        <WhyUsSection />
        <CTASection />
      </main>
      <Footer siteSettings={siteSettings} offices={offices} footerLinks={footerLinks} />
      <GoToTopButton />
      <ZapierChatbot />
      <WhatsAppFloat whatsappNumber={siteSettings?.whatsappNumber} />
    </div>
  );
}
