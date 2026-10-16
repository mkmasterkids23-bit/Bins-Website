"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Trash2, Save, X, Pencil } from "lucide-react";

interface Category {
  id: string;
  icon: string;
  title: string;
  tag: string;
  description: string;
  imageUrl: string;
  gradient: string;
  order: number;
}

const empty = {
  icon: "GraduationCap",
  title: "",
  tag: "",
  description: "",
  imageUrl: "",
  gradient: "from-[#a0c000] to-[#7a9a00]",
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!form.title) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        order: editingId
          ? categories.find((c) => c.id === editingId)?.order ?? 0
          : categories.length,
      };

      const method = editingId ? "PUT" : "POST";
      if (editingId) (body as Record<string, unknown>).id = editingId;

      await fetch("/api/categories", {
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
    if (!confirm("Delete this category and all its agents?")) return;
    await fetch(`/api/categories/${id}`, { method: "DELETE" });
    load();
  };

  const startEdit = (c: Category) => {
    setEditingId(c.id);
    setForm({
      icon: c.icon,
      title: c.title,
      tag: c.tag,
      description: c.description,
      imageUrl: c.imageUrl,
      gradient: c.gradient,
    });
  };

  const update = (key: string, value: string) =>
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
        <h1 className="text-2xl font-bold text-white">Agent Categories</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage agent categories
        </p>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          {editingId ? "Edit Category" : "Add New Category"}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Icon Name</Label>
            <Input
              value={form.icon}
              onChange={(e) => update("icon", e.target.value)}
              placeholder="GraduationCap"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Title</Label>
            <Input
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="Education AI Agents"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Tag</Label>
            <Input
              value={form.tag}
              onChange={(e) => update("tag", e.target.value)}
              placeholder="Education"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Gradient</Label>
            <Input
              value={form.gradient}
              onChange={(e) => update("gradient", e.target.value)}
              placeholder="from-[#a0c000] to-[#7a9a00]"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-slate-300">Image URL</Label>
            <Input
              value={form.imageUrl}
              onChange={(e) => update("imageUrl", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-slate-300">Description</Label>
            <Textarea
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              rows={3}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleSave}
            disabled={saving || !form.title}
            className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"
          >
            <Save size={14} className="mr-1" />
            {saving ? "Saving..." : editingId ? "Update" : "Add Category"}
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

      <div className="space-y-2">
        {categories.length === 0 && (
          <p className="text-slate-500 text-sm">No categories yet.</p>
        )}
        {categories.map((c) => (
          <div
            key={c.id}
            className="bg-[#0a1120] border border-white/5 rounded-lg p-4 flex items-center justify-between gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white truncate">
                {c.title}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {c.icon} · {c.tag}
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => startEdit(c)}
                className="text-slate-400 hover:text-white h-8 px-2"
              >
                <Pencil size={14} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleDelete(c.id)}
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
