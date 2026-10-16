"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface Service { id: string; icon: string; title: string; description: string; fullDesc: string; imageUrl: string; features: string; deliverables: string; order: number; }

const parseJSON = (s: string) => { try { return JSON.parse(s).join(", "); } catch { return ""; } };

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [n, setN] = useState({ icon: "Brain", title: "", description: "", fullDesc: "", imageUrl: "/images/hero-bg.png", features: "", deliverables: "" });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/services").then((r) => r.json()).then((d) => setServices(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateService = async (s: Service) => {
    setSaving(s.id);
    try { await fetch("/api/services", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, icon: s.icon, title: s.title, description: s.description, fullDesc: s.fullDesc, imageUrl: s.imageUrl, features: JSON.stringify(s.features.split(",").map((x) => x.trim()).filter(Boolean)), deliverables: JSON.stringify(s.deliverables.split(",").map((x) => x.trim()).filter(Boolean)), order: s.order }) }); setSaved(s.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addService = async () => {
    if (!n.title) return; setAdding(true);
    try { await fetch("/api/services", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...n, features: JSON.stringify(n.features.split(",").map((x) => x.trim()).filter(Boolean)), deliverables: JSON.stringify(n.deliverables.split(",").map((x) => x.trim()).filter(Boolean)), order: services.length }) }); setN({ icon: "Brain", title: "", description: "", fullDesc: "", imageUrl: "/images/hero-bg.png", features: "", deliverables: "" }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteService = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/services/${id}`, { method: "DELETE" }); setServices((p) => p.filter((s) => s.id !== id)); };
  const u = (id: string, field: string, value: string) => { setServices((p) => p.map((s) => s.id === id ? { ...s, [field]: value } : s)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Services</h1><p className="text-sm text-slate-400 mt-1">Manage services shown on your site</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Service</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={n.icon} onChange={(e) => setN({ ...n, icon: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Title</Label><Input value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Short Description</Label><Textarea value={n.description} onChange={(e) => setN({ ...n, description: e.target.value })} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Full Description</Label><Textarea value={n.fullDesc} onChange={(e) => setN({ ...n, fullDesc: e.target.value })} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Image URL</Label><Input value={n.imageUrl} onChange={(e) => setN({ ...n, imageUrl: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Features (comma separated)</Label><Textarea value={n.features} onChange={(e) => setN({ ...n, features: e.target.value })} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Deliverables (comma separated)</Label><Textarea value={n.deliverables} onChange={(e) => setN({ ...n, deliverables: e.target.value })} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addService} disabled={adding || !n.title} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Service"}</Button>
      </div>

      {services.map((s, i) => (
        <div key={s.id} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Service {i + 1}: {s.title}</h2>
            <div className="flex gap-2">
              <Button onClick={() => updateService(s)} disabled={saving === s.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === s.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === s.id ? "Saving..." : saved === s.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteService(s.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label className="text-slate-300">Icon Name</Label><Input value={s.icon} onChange={(e) => u(s.id, "icon", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Title</Label><Input value={s.title} onChange={(e) => u(s.id, "title", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Short Description</Label><Textarea value={s.description} onChange={(e) => u(s.id, "description", e.target.value)} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Full Description</Label><Textarea value={s.fullDesc} onChange={(e) => u(s.id, "fullDesc", e.target.value)} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Image URL</Label><Input value={s.imageUrl} onChange={(e) => u(s.id, "imageUrl", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Features (comma separated)</Label><Textarea value={parseJSON(s.features)} onChange={(e) => u(s.id, "features", e.target.value)} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Deliverables (comma separated)</Label><Textarea value={parseJSON(s.deliverables)} onChange={(e) => u(s.id, "deliverables", e.target.value)} rows={2} className="bg-white/5 border-white/10 text-white" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
