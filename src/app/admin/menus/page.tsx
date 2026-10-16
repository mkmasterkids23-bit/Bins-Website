"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Plus,
  Trash2,
  ExternalLink,
  Save,
  ChevronDown,
  ChevronRight,
  Pencil,
  X,
} from "lucide-react";

interface SubMenuItem {
  id: string;
  label: string;
  href: string;
  external: boolean;
  order: number;
}

interface MenuItem {
  id: string;
  label: string;
  href: string;
  external: boolean;
  order: number;
  children: SubMenuItem[];
}

export default function MenusPage() {
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    label: "",
    href: "",
    external: false,
    order: 0,
  });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const [addingSubFor, setAddingSubFor] = useState<string | null>(null);
  const [editSubId, setEditSubId] = useState<string | null>(null);
  const [subForm, setSubForm] = useState({
    label: "",
    href: "",
    external: false,
    order: 0,
  });

  const loadMenus = async () => {
    try {
      const res = await fetch("/api/menus");
      const data = await res.json();
      setMenus(Array.isArray(data) ? data : []);
    } catch {
      /* empty */
    }
    setLoading(false);
  };

  useEffect(() => {
    loadMenus();
  }, []);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAdd = () => {
    setForm({
      label: "",
      href: "",
      external: false,
      order: menus.length,
    });
    setEditId(null);
    setShowAdd(true);
  };

  const handleEdit = (item: MenuItem) => {
    setForm({
      label: item.label,
      href: item.href,
      external: item.external,
      order: item.order,
    });
    setEditId(item.id);
    setShowAdd(true);
  };

  const handleSave = async () => {
    if (!form.label || !form.href) return;
    setSaving(true);
    try {
      if (editId) {
        await fetch("/api/menus", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editId, ...form }),
        });
      } else {
        await fetch("/api/menus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, children: [] }),
        });
      }
      setShowAdd(false);
      setEditId(null);
      setForm({ label: "", href: "", external: false, order: 0 });
      loadMenus();
    } catch {
      /* empty */
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this menu item and all its sub-items?")) return;
    try {
      await fetch(`/api/menus/${id}`, { method: "DELETE" });
      loadMenus();
    } catch {
      /* empty */
    }
  };

  const startAddSub = (parentId: string) => {
    const parent = menus.find((m) => m.id === parentId);
    setSubForm({
      label: "",
      href: "",
      external: false,
      order: parent?.children?.length ?? 0,
    });
    setAddingSubFor(parentId);
    setEditSubId(null);
    setExpanded((prev) => new Set(prev).add(parentId));
  };

  const startEditSub = (parentId: string, sub: SubMenuItem) => {
    setSubForm({
      label: sub.label,
      href: sub.href,
      external: sub.external,
      order: sub.order,
    });
    setAddingSubFor(parentId);
    setEditSubId(sub.id);
  };

  const handleSaveSub = async () => {
    if (!subForm.label || !subForm.href || !addingSubFor) return;
    setSaving(true);
    try {
      if (editSubId) {
        await fetch("/api/sub-menus", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editSubId, ...subForm }),
        });
      } else {
        await fetch("/api/sub-menus", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId: addingSubFor, ...subForm }),
        });
      }
      setAddingSubFor(null);
      setEditSubId(null);
      setSubForm({ label: "", href: "", external: false, order: 0 });
      loadMenus();
    } catch {
      /* empty */
    }
    setSaving(false);
  };

  const handleDeleteSub = async (id: string) => {
    if (!confirm("Delete this sub-item?")) return;
    try {
      await fetch(`/api/sub-menus/${id}`, { method: "DELETE" });
      loadMenus();
    } catch {
      /* empty */
    }
  };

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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Navigation Menus
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage dropdown menus and sub-items for the navbar
          </p>
        </div>
        <Button
          onClick={handleAdd}
          className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"
        >
          <Plus className="w-4 h-4 mr-2" /> Add Menu Item
        </Button>
      </div>

      {showAdd && (
        <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-4">
          <h3 className="font-bold text-white">
            {editId ? "Edit Menu Item" : "Add New Menu Item"}
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Label</Label>
              <Input
                value={form.label}
                onChange={(e) =>
                  setForm({ ...form, label: e.target.value })
                }
                placeholder="e.g. Services"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-300">Link (URL or #section)</Label>
              <Input
                value={form.href}
                onChange={(e) => {
                  const val = e.target.value;
                  const isUrl =
                    val.startsWith("http://") ||
                    val.startsWith("https://") ||
                    val.startsWith("mailto:") ||
                    val.startsWith("tel:");
                  setForm({ ...form, href: val, external: isUrl ? true : form.external });
                }}
                placeholder="e.g. #services, https://example.com"
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.external}
                onChange={(e) =>
                  setForm({ ...form, external: e.target.checked })
                }
                className="rounded border-white/20 bg-white/5"
              />
              Open in new tab
            </label>
            <div className="flex items-center gap-2">
              <Label className="text-slate-300 text-sm">Order:</Label>
              <Input
                type="number"
                value={form.order}
                onChange={(e) =>
                  setForm({
                    ...form,
                    order: parseInt(e.target.value) || 0,
                  })
                }
                className="bg-white/5 border-white/10 text-white w-20"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={saving || !form.label || !form.href}
              className="bg-[#a0c000] text-[#04080f] font-bold"
            >
              <Save className="w-4 h-4 mr-2" />{" "}
              {saving ? "Saving..." : "Save"}
            </Button>
            <Button
              onClick={() => {
                setShowAdd(false);
                setEditId(null);
              }}
              variant="outline"
              className="border-white/10 text-slate-300"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {menus.length === 0 && (
          <p className="text-slate-500 text-center py-10">
            No menu items yet. Add your first one above.
          </p>
        )}
        {menus.map((item) => (
          <div key={item.id} className="bg-[#0a1120] border border-white/5 rounded-xl overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 hover:border-[#a0c000]/20 transition-colors group">
              <button
                onClick={() => toggleExpand(item.id)}
                className="text-slate-500 hover:text-white transition-colors"
              >
                {expanded.has(item.id) ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
              <span className="text-xs text-slate-600 w-6 text-center">
                {item.order}
              </span>
              <span className="text-sm text-white font-medium flex-1">
                {item.label}
              </span>
              <span className="text-xs text-slate-500 truncate max-w-[200px]">
                {item.href}
              </span>
              {item.external && (
                <ExternalLink className="w-3 h-3 text-slate-500 flex-shrink-0" />
              )}
              {item.children && item.children.length > 0 && (
                <span className="text-[10px] bg-white/5 text-slate-400 px-1.5 py-0.5 rounded">
                  {item.children.length} sub{item.children.length !== 1 ? "s" : ""}
                </span>
              )}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => startAddSub(item.id)}
                  className="text-xs text-[#a0c000] hover:text-[#c0e000] px-2 py-1 rounded bg-[#a0c000]/10 border border-[#a0c000]/20 transition-colors font-medium"
                >
                  + Add Sub-item
                </button>
                <button
                  onClick={() => handleEdit(item)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-red-400 hover:text-red-300 p-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {expanded.has(item.id) && item.children && item.children.length > 0 && (
              <div className="border-t border-white/5 ml-10 mr-4 mb-3">
                {item.children.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-white/[0.02] transition-colors group/sub"
                  >
                    <span className="text-xs text-slate-600 w-6 text-center">
                      {sub.order}
                    </span>
                    <span className="text-sm text-slate-300 flex-1">
                      {sub.label}
                    </span>
                    <span className="text-xs text-slate-600 truncate max-w-[180px]">
                      {sub.href}
                    </span>
                    {sub.external && (
                      <ExternalLink className="w-3 h-3 text-slate-600 flex-shrink-0" />
                    )}
                    <div className="flex items-center gap-1 opacity-0 group-hover/sub:opacity-100 transition-opacity">
                      <button
                        onClick={() => startEditSub(item.id, sub)}
                        className="text-xs text-slate-400 hover:text-white px-2 py-1 transition-colors"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDeleteSub(sub.id)}
                        className="text-red-400 hover:text-red-300 p-1 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {addingSubFor === item.id && (
              <div className="border-t border-white/5 mx-4 mb-3 mt-1 p-3 bg-white/[0.02] rounded-lg space-y-3">
                <h4 className="text-xs font-semibold text-[#a0c000] uppercase tracking-wider">
                  {editSubId ? "Edit Sub-item" : "Add Sub-item"}
                </h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-slate-400 text-xs">Label</Label>
                    <Input
                      value={subForm.label}
                      onChange={(e) =>
                        setSubForm({ ...subForm, label: e.target.value })
                      }
                      placeholder="e.g. AI Strategy"
                      className="bg-white/5 border-white/10 text-white h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-slate-400 text-xs">Link</Label>
                    <Input
                      value={subForm.href}
                      onChange={(e) => {
                        const val = e.target.value;
                        const isUrl =
                          val.startsWith("http://") ||
                          val.startsWith("https://");
                        setSubForm({
                          ...subForm,
                          href: val,
                          external: isUrl ? true : subForm.external,
                        });
                      }}
                      placeholder="e.g. /services/ai"
                      className="bg-white/5 border-white/10 text-white h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={subForm.external}
                      onChange={(e) =>
                        setSubForm({
                          ...subForm,
                          external: e.target.checked,
                        })
                      }
                      className="rounded border-white/20 bg-white/5"
                    />
                    New tab
                  </label>
                  <div className="flex items-center gap-2">
                    <Label className="text-slate-400 text-xs">Order:</Label>
                    <Input
                      type="number"
                      value={subForm.order}
                      onChange={(e) =>
                        setSubForm({
                          ...subForm,
                          order: parseInt(e.target.value) || 0,
                        })
                      }
                      className="bg-white/5 border-white/10 text-white w-16 h-8 text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleSaveSub}
                    disabled={saving || !subForm.label || !subForm.href}
                    size="sm"
                    className="bg-[#a0c000] text-[#04080f] font-bold h-8"
                  >
                    <Save className="w-3 h-3 mr-1" />{" "}
                    {saving ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    onClick={() => {
                      setAddingSubFor(null);
                      setEditSubId(null);
                    }}
                    size="sm"
                    variant="outline"
                    className="border-white/10 text-slate-300 h-8"
                  >
                    <X className="w-3 h-3 mr-1" /> Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
