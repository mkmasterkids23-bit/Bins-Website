"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Save, X, Pencil } from "lucide-react";

interface Category {
  id: string;
  title: string;
}

interface Agent {
  id: string;
  name: string;
  shortDesc: string;
  fullDesc: string;
  features: string;
  tech: string;
  isBuilt: boolean;
  categoryId: string;
  order: number;
}

const empty = {
  name: "",
  shortDesc: "",
  fullDesc: "",
  features: "",
  tech: "",
  isBuilt: false,
  categoryId: "",
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState("all");

  const load = () => {
    Promise.all([
      fetch("/api/agents").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ])
      .then(([a, c]) => {
        setAgents(Array.isArray(a) ? a : []);
        setCategories(Array.isArray(c) ? c : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filterCat === "all"
      ? agents
      : agents.filter((a) => a.categoryId === filterCat);

  const handleSave = async () => {
    if (!form.name || !form.categoryId) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        features: JSON.stringify(
          form.features
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        tech: JSON.stringify(
          form.tech
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        ),
        order: editingId
          ? agents.find((a) => a.id === editingId)?.order ?? 0
          : agents.length,
      };

      const method = editingId ? "PUT" : "POST";
      if (editingId) (body as Record<string, unknown>).id = editingId;

      await fetch("/api/agents", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      setForm(empty);
      setEditingId(null);
      load();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this agent?")) return;
    await fetch(`/api/agents/${id}`, { method: "DELETE" });
    load();
  };

  const startEdit = (a: Agent) => {
    setEditingId(a.id);
    let feats = "";
    let t = "";
    try {
      feats = JSON.parse(a.features).join(", ");
    } catch {}
    try {
      t = JSON.parse(a.tech).join(", ");
    } catch {}
    setForm({
      name: a.name,
      shortDesc: a.shortDesc,
      fullDesc: a.fullDesc,
      features: feats,
      tech: t,
      isBuilt: a.isBuilt,
      categoryId: a.categoryId,
    });
  };

  const update = (key: string, value: string | boolean) =>
    setForm((p) => ({ ...p, [key]: value }));

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-white/5 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">AI Agents</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage AI agents across categories
        </p>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          {editingId ? "Edit Agent" : "Add New Agent"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Name</Label>
            <Input
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="AI Student Helpdesk Agent"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Category</Label>
            <select
              value={form.categoryId}
              onChange={(e) => update("categoryId", e.target.value)}
              className="w-full h-9 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white outline-none focus:border-[#a0c000]"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#0a1120]">
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-slate-300">Short Description</Label>
            <Input
              value={form.shortDesc}
              onChange={(e) => update("shortDesc", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-slate-300">Full Description</Label>
            <Textarea
              value={form.fullDesc}
              onChange={(e) => update("fullDesc", e.target.value)}
              rows={3}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Features (comma separated)</Label>
            <Textarea
              value={form.features}
              onChange={(e) => update("features", e.target.value)}
              rows={2}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Tech (comma separated)</Label>
            <Textarea
              value={form.tech}
              onChange={(e) => update("tech", e.target.value)}
              rows={2}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              checked={form.isBuilt}
              onCheckedChange={(v) => update("isBuilt", v)}
            />
            <Label className="text-slate-300">Is Built</Label>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleSave}
            disabled={saving || !form.name || !form.categoryId}
            className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"
          >
            <Save size={14} className="mr-1" />
            {saving ? "Saving..." : editingId ? "Update" : "Add Agent"}
          </Button>
          {editingId && (
            <Button
              onClick={() => {
                setEditingId(null);
                setForm(empty);
              }}
              variant="outline"
              className="border-white/10 text-slate-300"
            >
              <X size={14} className="mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Label className="text-slate-300 text-sm">Filter:</Label>
        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="h-9 rounded-md border border-white/10 bg-white/5 px-3 text-sm text-white outline-none focus:border-[#a0c000]"
        >
          <option value="all" className="bg-[#0a1120]">
            All Categories
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id} className="bg-[#0a1120]">
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 && (
          <p className="text-slate-500 text-sm">No agents yet.</p>
        )}
        {filtered.map((a) => (
          <div
            key={a.id}
            className="bg-[#0a1120] border border-white/5 rounded-lg p-4 flex items-center justify-between gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">
                {a.name}
                {a.isBuilt && (
                  <span className="ml-2 text-[10px] bg-[#a0c000]/10 text-[#c0e000] px-1.5 py-0.5 rounded">
                    Built
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {categories.find((c) => c.id === a.categoryId)?.title || "Unknown"}
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => startEdit(a)}
                className="text-slate-400 hover:text-white h-8 px-2"
              >
                <Pencil size={14} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDelete(a.id)}
                className="text-slate-400 hover:text-red-400 h-8 px-2"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
