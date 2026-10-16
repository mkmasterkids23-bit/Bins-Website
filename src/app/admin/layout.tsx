"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Settings,
  BarChart3,
  Briefcase,
  Bot,
  Tags,
  Workflow,
  ShieldCheck,
  FolderKanban,
  Building2,
  Link2,
  LogOut,
  Menu,
  X,
  PanelLeftOpen,
  Download,
  Trash2,
} from "lucide-react";

const navLinks = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Site Settings", href: "/admin/settings", icon: Settings },
  { label: "Navigation Menu", href: "/admin/menus", icon: PanelLeftOpen },
  { label: "Stats", href: "/admin/stats", icon: BarChart3 },
  { label: "Services", href: "/admin/services", icon: Briefcase },
  { label: "AI Agents", href: "/admin/agents", icon: Bot },
  { label: "Agent Categories", href: "/admin/categories", icon: Tags },
  { label: "Process Steps", href: "/admin/process", icon: Workflow },
  { label: "Trusted By", href: "/admin/trusted", icon: ShieldCheck },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Offices", href: "/admin/offices", icon: Building2 },
  { label: "Footer Links", href: "/admin/footer-links", icon: Link2 },
  { label: "Downloads", href: "/admin/downloads", icon: Download },
  { label: "Trash", href: "/admin/trash", icon: Trash2 },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/login") {
      setLoading(false);
      return;
    }
    fetch("/api/auth/me")
      .then((res) => {
        if (!res.ok) router.replace("/admin/login");
        else setLoading(false);
      })
      .catch(() => router.replace("/admin/login"));
  }, [router, pathname]);

  if (pathname === "/admin/login") return <>{children}</>;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#04080f] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#a0c000] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen bg-[#04080f] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0a1120] border-r border-white/5 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5 border-b border-white/5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                BinS AI
              </h1>
              <p className="text-[10px] text-[#a0c000] uppercase tracking-[0.2em] font-medium">
                Admin Panel
              </p>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {navLinks.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/admin" && pathname.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#a0c000]/10 text-[#c0e000]"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon size={18} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/5 transition-colors"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 bg-[#04080f]/80 backdrop-blur-md border-b border-white/5 px-4 py-3 lg:px-6 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <Menu size={20} />
          </button>
          <h2 className="text-sm font-medium text-slate-300">
            {navLinks.find(
              (l) =>
                l.href === pathname ||
                (l.href !== "/admin" && pathname.startsWith(l.href))
            )?.label || "Admin"}
          </h2>
        </header>
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
