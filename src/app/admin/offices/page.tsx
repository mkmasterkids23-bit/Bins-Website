"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface Office { id: string; city: string; address: string; phone: string; order: number; }

export default function OfficesPage() {
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [n, setN] = useState({ city: "", address: "", phone: "" });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/offices").then((r) => r.json()).then((d) => setOffices(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateOffice = async (o: Office) => {
    setSaving(o.id);
    try { await fetch("/api/offices", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: o.id, city: o.city, address: o.address, phone: o.phone, order: o.order }) }); setSaved(o.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addOffice = async () => {
    if (!n.city) return; setAdding(true);
    try { await fetch("/api/offices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...n, order: offices.length }) }); setN({ city: "", address: "", phone: "" }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteOffice = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/offices/${id}`, { method: "DELETE" }); setOffices((p) => p.filter((o) => o.id !== id)); };
  const u = (id: string, field: string, value: string) => { setOffices((p) => p.map((o) => o.id === id ? { ...o, [field]: value } : o)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Offices</h1><p className="text-sm text-slate-400 mt-1">Manage office locations</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Office</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label className="text-slate-300">City</Label><Input value={n.city} onChange={(e) => setN({ ...n, city: e.target.value })} placeholder="London" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Phone</Label><Input value={n.phone} onChange={(e) => setN({ ...n, phone: e.target.value })} placeholder="+447 8541 35407" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Address</Label><Input value={n.address} onChange={(e) => setN({ ...n, address: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addOffice} disabled={adding || !n.city} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Office"}</Button>
      </div>

      {offices.map((o, i) => (
        <div key={o.id} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Office {i + 1}: {o.city}</h2>
            <div className="flex gap-2">
              <Button onClick={() => updateOffice(o)} disabled={saving === o.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === o.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === o.id ? "Saving..." : saved === o.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteOffice(o.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><Label className="text-slate-300">City</Label><Input value={o.city} onChange={(e) => u(o.id, "city", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Phone</Label><Input value={o.phone} onChange={(e) => u(o.id, "phone", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Address</Label><Input value={o.address} onChange={(e) => u(o.id, "address", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
