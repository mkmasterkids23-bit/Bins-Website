"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, RotateCcw, AlertTriangle, Search, X } from "lucide-react";

interface TrashItem {
  id: string;
  type: string;
  label: string;
  deletedAt: string;
}

const typeColors: Record<string, string> = {
  Stat: "text-blue-400 bg-blue-400/10",
  Service: "text-purple-400 bg-purple-400/10",
  "Agent Category": "text-pink-400 bg-pink-400/10",
  Agent: "text-orange-400 bg-orange-400/10",
  "Process Step": "text-cyan-400 bg-cyan-400/10",
  "Trusted By": "text-emerald-400 bg-emerald-400/10",
  Office: "text-yellow-400 bg-yellow-400/10",
  Project: "text-red-400 bg-red-400/10",
  "Pricing Plan": "text-indigo-400 bg-indigo-400/10",
  "Footer Link": "text-teal-400 bg-teal-400/10",
  "Menu Item": "text-violet-400 bg-violet-400/10",
  "Sub Menu": "text-fuchsia-400 bg-fuchsia-400/10",
  Download: "text-lime-400 bg-lime-400/10",
};

const typeEndpoints: Record<string, string> = {
  Stat: "stats",
  Service: "services",
  "Agent Category": "agent-categories",
  Agent: "agents",
  "Process Step": "process",
  "Trusted By": "trusted",
  Office: "offices",
  Project: "projects",
  "Pricing Plan": "pricing",
  "Footer Link": "footer-links",
  "Menu Item": "menus",
  "Sub Menu": "sub-menus",
  Download: "downloads",
};

export default function TrashPage() {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [restoring, setRestoring] = useState<string | null>(null);

  const loadTrash = async () => {
    try {
      const res = await fetch("/api/trash");
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      /* empty */
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleRestore = async (item: TrashItem) => {
    const endpoint = typeEndpoints[item.type];
    if (!endpoint) return;
    setRestoring(item.id);
    try {
      await fetch(`/api/${endpoint}/${item.id}`, { method: "PATCH" });
      loadTrash();
    } catch {
      /* empty */
    }
    setRestoring(null);
  };

  const handlePermanentDelete = async (item: TrashItem) => {
    if (!confirm(`Permanently delete "${item.label}"? This cannot be undone.`)) return;
    const endpoint = typeEndpoints[item.type];
    if (!endpoint) return;
    try {
      const res = await fetch(`/api/${endpoint}/${item.id}`, {
        method: "DELETE",
        headers: { "X-Permanent": "true" },
      });
      if (res.ok) {
        loadTrash();
      }
    } catch {
      /* empty */
    }
  };

  const filtered = items.filter((item) => {
    const matchesSearch = item.label.toLowerCase().includes(search.toLowerCase()) || item.type.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === "all" || item.type === filterType;
    return matchesSearch && matchesType;
  });

  const types = [...new Set(items.map((i) => i.type))].sort();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 bg-white/5 rounded-lg animate-pulse" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Trash</h1>
        <p className="text-sm text-slate-400 mt-1">
          Soft-deleted items can be restored. Permanent delete cannot be undone.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deleted items..."
            className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#a0c000]/50"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#a0c000]/50"
        >
          <option value="all">All Types</option>
          {types.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Trash2 className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 text-sm">
            {items.length === 0 ? "Trash is empty." : "No items match your search."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 px-4 py-3 bg-[#0a1120] border border-white/5 rounded-xl hover:border-red-500/20 transition-colors group"
            >
              <Trash2 className="w-4 h-4 text-slate-600 flex-shrink-0" />
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded ${typeColors[item.type] || "text-slate-400 bg-slate-400/10"}`}>
                {item.type}
              </span>
              <span className="text-sm text-white flex-1 min-w-0 truncate">{item.label}</span>
              <span className="text-[10px] text-slate-600 hidden sm:block">
                {new Date(item.deletedAt).toLocaleDateString()}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  onClick={() => handleRestore(item)}
                  disabled={restoring === item.id}
                  size="sm"
                  className="h-7 px-2 text-[10px] bg-[#a0c000]/10 text-[#a0c000] border border-[#a0c000]/20 hover:bg-[#a0c000]/20"
                >
                  <RotateCcw className="w-3 h-3 mr-1" /> {restoring === item.id ? "..." : "Restore"}
                </Button>
                <Button
                  onClick={() => handlePermanentDelete(item)}
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-[10px] border-red-500/20 text-red-400 hover:bg-red-500/10"
                >
                  <AlertTriangle className="w-3 h-3 mr-1" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
