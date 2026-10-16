"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface Step { id: string; num: string; title: string; description: string; icon: string; order: number; }

export default function ProcessPage() {
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [n, setN] = useState({ num: "", title: "", description: "", icon: "Search" });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/process").then((r) => r.json()).then((d) => setSteps(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateStep = async (s: Step) => {
    setSaving(s.id);
    try { await fetch("/api/process", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, num: s.num, title: s.title, description: s.description, icon: s.icon, order: s.order }) }); setSaved(s.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addStep = async () => {
    if (!n.title) return; setAdding(true);
    try { await fetch("/api/process", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...n, order: steps.length }) }); setN({ num: "", title: "", description: "", icon: "Search" }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteStep = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/process/${id}`, { method: "DELETE" }); setSteps((p) => p.filter((s) => s.id !== id)); };
  const u = (id: string, field: string, value: string) => { setSteps((p) => p.map((s) => s.id === id ? { ...s, [field]: value } : s)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Process Steps</h1><p className="text-sm text-slate-400 mt-1">Manage the "How We Work" process steps</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Step</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label className="text-slate-300">Number</Label><Input value={n.num} onChange={(e) => setN({ ...n, num: e.target.value })} placeholder="01" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={n.icon} onChange={(e) => setN({ ...n, icon: e.target.value })} placeholder="Search" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Title</Label><Input value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} placeholder="Identify" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Description</Label><Textarea value={n.description} onChange={(e) => setN({ ...n, description: e.target.value })} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addStep} disabled={adding || !n.title} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Step"}</Button>
      </div>

      {steps.map((s) => (
        <div key={s.id} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Step {s.num}: {s.title}</h2>
            <div className="flex gap-2">
              <Button onClick={() => updateStep(s)} disabled={saving === s.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === s.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === s.id ? "Saving..." : saved === s.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteStep(s.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label className="text-slate-300">Number</Label><Input value={s.num} onChange={(e) => u(s.id, "num", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={s.icon} onChange={(e) => u(s.id, "icon", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Title</Label><Input value={s.title} onChange={(e) => u(s.id, "title", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Description</Label><Textarea value={s.description} onChange={(e) => u(s.id, "description", e.target.value)} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
