"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface TrustedItem { id: string; name: string; order: number; }

export default function TrustedPage() {
  const [items, setItems] = useState<TrustedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/trusted").then((r) => r.json()).then((d) => setItems(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateItem = async (item: TrustedItem) => {
    setSaving(item.id);
    try { await fetch("/api/trusted", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, name: item.name, order: item.order }) }); setSaved(item.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addItem = async () => {
    if (!newName.trim()) return; setAdding(true);
    try { await fetch("/api/trusted", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName.trim(), order: items.length }) }); setNewName(""); load(); } catch {} finally { setAdding(false); }
  };
  const deleteItem = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/trusted/${id}`, { method: "DELETE" }); setItems((p) => p.filter((i) => i.id !== id)); };
  const u = (id: string, value: string) => { setItems((p) => p.map((i) => i.id === id ? { ...i, name: value } : i)); };

  if (loading) return <div className="h-24 bg-white/5 rounded-xl animate-pulse" />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Trusted By</h1><p className="text-sm text-slate-400 mt-1">Manage companies shown in the trusted section</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Company</h2>
        <div className="flex gap-2">
          <Input value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addItem()} placeholder="Company name" className="bg-white/5 border-white/10 text-white flex-1" />
          <Button onClick={addItem} disabled={adding || !newName.trim()} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add"}</Button>
        </div>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Trusted Companies ({items.length})</h2>
        <div className="space-y-3">
          {items.map((item, i) => (
            <div key={item.id} className="flex items-center gap-3">
              <span className="text-xs text-slate-600 w-6">{i + 1}.</span>
              <Input value={item.name} onChange={(e) => u(item.id, e.target.value)} className="bg-white/5 border-white/10 text-white flex-1" />
              <Button onClick={() => updateItem(item)} disabled={saving === item.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === item.id ? <CheckCircle size={14} /> : <Save size={14} />} {saving === item.id ? "..." : saved === item.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteItem(item.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          ))}
        </div>
        {items.length === 0 && <p className="text-slate-500 text-sm">No companies yet.</p>}
      </div>
    </div>
  );
}
