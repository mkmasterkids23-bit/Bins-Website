"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface Stat { id: string; icon: string; value: number; suffix: string; label: string; sub: string; order: number; }

export default function StatsPage() {
  const [stats, setStats] = useState<Stat[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [newForm, setNewForm] = useState({ icon: "Globe", value: "", suffix: "", label: "", sub: "" });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/stats").then((r) => r.json()).then((d) => setStats(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateStat = async (s: Stat) => {
    setSaving(s.id);
    try { await fetch("/api/stats", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, icon: s.icon, value: Number(s.value), suffix: s.suffix, label: s.label, sub: s.sub, order: s.order }) }); setSaved(s.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addStat = async () => {
    if (!newForm.label) return; setAdding(true);
    try { await fetch("/api/stats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ icon: newForm.icon, value: Number(newForm.value) || 0, suffix: newForm.suffix, label: newForm.label, sub: newForm.sub, order: stats.length }) }); setNewForm({ icon: "Globe", value: "", suffix: "", label: "", sub: "" }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteStat = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/stats/${id}`, { method: "DELETE" }); setStats((p) => p.filter((s) => s.id !== id)); };
  const updateField = (id: string, field: string, value: string | number) => { setStats((p) => p.map((s) => s.id === id ? { ...s, [field]: value } : s)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Stats</h1><p className="text-sm text-slate-400 mt-1">Manage homepage statistics</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Stat</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={newForm.icon} onChange={(e) => setNewForm({ ...newForm, icon: e.target.value })} placeholder="Globe" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Value</Label><Input type="number" value={newForm.value} onChange={(e) => setNewForm({ ...newForm, value: e.target.value })} placeholder="3" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Suffix</Label><Input value={newForm.suffix} onChange={(e) => setNewForm({ ...newForm, suffix: e.target.value })} placeholder="/7" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Label</Label><Input value={newForm.label} onChange={(e) => setNewForm({ ...newForm, label: e.target.value })} placeholder="Global Offices" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 sm:col-span-2"><Label className="text-slate-300">Subtitle</Label><Input value={newForm.sub} onChange={(e) => setNewForm({ ...newForm, sub: e.target.value })} placeholder="UK · Oman · Pakistan" className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addStat} disabled={adding || !newForm.label} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Stat"}</Button>
      </div>

      {stats.map((s, i) => (
        <div key={s.id} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Stat {i + 1}: {s.label}</h2>
            <div className="flex gap-2">
              <Button onClick={() => updateStat(s)} disabled={saving === s.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === s.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === s.id ? "Saving..." : saved === s.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteStat(s.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={s.icon} onChange={(e) => updateField(s.id, "icon", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Value</Label><Input type="number" value={s.value} onChange={(e) => updateField(s.id, "value", parseInt(e.target.value) || 0)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Suffix</Label><Input value={s.suffix} onChange={(e) => updateField(s.id, "suffix", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Label</Label><Input value={s.label} onChange={(e) => updateField(s.id, "label", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 sm:col-span-2"><Label className="text-slate-300">Subtitle</Label><Input value={s.sub} onChange={(e) => updateField(s.id, "sub", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
