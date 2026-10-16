"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Bot,
  FolderKanban,
  Building2,
  ArrowRight,
} from "lucide-react";

interface Counts {
  services: number;
  agents: number;
  projects: number;
  offices: number;
}

export default function AdminDashboard() {
  const [counts, setCounts] = useState<Counts>({
    services: 0,
    agents: 0,
    projects: 0,
    offices: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/services").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/agents").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/projects").then((r) => (r.ok ? r.json() : [])),
      fetch("/api/offices").then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([services, agents, projects, offices]) => {
        setCounts({
          services: Array.isArray(services) ? services.length : 0,
          agents: Array.isArray(agents) ? agents.length : 0,
          projects: Array.isArray(projects) ? projects.length : 0,
          offices: Array.isArray(offices) ? offices.length : 0,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      label: "Total Services",
      value: counts.services,
      icon: Briefcase,
      href: "/admin/services",
      color: "from-[#a0c000] to-[#7a9a00]",
    },
    {
      label: "Total Agents",
      value: counts.agents,
      icon: Bot,
      href: "/admin/agents",
      color: "from-[#10B981] to-[#059669]",
    },
    {
      label: "Total Projects",
      value: counts.projects,
      icon: FolderKanban,
      href: "/admin/projects",
      color: "from-[#c0e000] to-[#a0c000]",
    },
    {
      label: "Total Offices",
      value: counts.offices,
      icon: Building2,
      href: "/admin/offices",
      color: "from-[#7a9a00] to-[#a0c000]",
    },
  ];

  const quickActions = [
    { label: "Manage Services", href: "/admin/services" },
    { label: "Manage Agents", href: "/admin/agents" },
    { label: "Site Settings", href: "/admin/settings" },
    { label: "Manage Projects", href: "/admin/projects" },
    { label: "Process Steps", href: "/admin/process" },
    { label: "Trusted By", href: "/admin/trusted" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400 mt-1">
          Overview of your site content
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="bg-[#0a1120] border border-white/5 rounded-xl p-5 hover:border-[#a0c000]/20 transition-colors group"
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-10 h-10 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center`}
                >
                  <Icon size={18} className="text-[#04080f]" />
                </div>
                <ArrowRight
                  size={14}
                  className="text-slate-600 group-hover:text-[#a0c000] transition-colors"
                />
              </div>
              <div className="text-2xl font-bold text-white">
                {loading ? (
                  <div className="w-12 h-7 bg-white/5 rounded animate-pulse" />
                ) : (
                  card.value
                )}
              </div>
              <div className="text-sm text-slate-400 mt-1">{card.label}</div>
            </Link>
          );
        })}
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/5 border border-white/5 hover:border-[#a0c000]/20 hover:bg-[#a0c000]/5 text-sm text-slate-300 hover:text-[#c0e000] transition-colors group"
            >
              {action.label}
              <ArrowRight
                size={14}
                className="text-slate-600 group-hover:text-[#a0c000] transition-colors"
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
