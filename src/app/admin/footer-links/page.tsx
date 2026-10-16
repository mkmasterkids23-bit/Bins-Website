"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface FooterLink { id: string; group: string; label: string; href: string; external: boolean; order: number; }

export default function FooterLinksPage() {
  const [links, setLinks] = useState<FooterLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [n, setN] = useState({ group: "", label: "", href: "", external: false });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/footer-links").then((r) => r.json()).then((d) => setLinks(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const grouped = links.reduce<Record<string, FooterLink[]>>((acc, link) => { (acc[link.group] = acc[link.group] || []).push(link); return acc; }, {});

  const updateLink = async (l: FooterLink) => {
    setSaving(l.id);
    try { await fetch("/api/footer-links", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: l.id, group: l.group, label: l.label, href: l.href, external: l.external, order: l.order }) }); setSaved(l.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addLink = async () => {
    if (!n.label || !n.group) return; setAdding(true);
    try { await fetch("/api/footer-links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...n, order: links.length }) }); setN({ group: "", label: "", href: "", external: false }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteLink = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/footer-links/${id}`, { method: "DELETE" }); setLinks((p) => p.filter((l) => l.id !== id)); };
  const u = (id: string, field: string, value: string | boolean) => { setLinks((p) => p.map((l) => l.id === id ? { ...l, [field]: value } : l)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Footer Links</h1><p className="text-sm text-slate-400 mt-1">Manage footer navigation links</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Link</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label className="text-slate-300">Group</Label><Input value={n.group} onChange={(e) => setN({ ...n, group: e.target.value })} placeholder="Company" className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Label</Label><Input value={n.label} onChange={(e) => setN({ ...n, label: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Href</Label><Input value={n.href} onChange={(e) => setN({ ...n, href: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addLink} disabled={adding || !n.label || !n.group} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Link"}</Button>
      </div>

      {Object.entries(grouped).map(([group, groupLinks]) => (
        <div key={group} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">{group} Links ({groupLinks.length})</h2>
          <div className="space-y-4">
            {groupLinks.map((l) => (
              <div key={l.id} className="bg-white/[0.02] border border-white/5 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{l.href}</span>
                  <div className="flex gap-2">
                    <Button onClick={() => updateLink(l)} disabled={saving === l.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === l.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === l.id ? "Saving..." : saved === l.id ? "Saved!" : "Save"}</Button>
                    <Button onClick={() => deleteLink(l.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1"><Label className="text-slate-400 text-xs">Group</Label><Input value={l.group} onChange={(e) => u(l.id, "group", e.target.value)} className="bg-white/5 border-white/10 text-white h-8 text-sm" /></div>
                  <div className="space-y-1"><Label className="text-slate-400 text-xs">Label</Label><Input value={l.label} onChange={(e) => u(l.id, "label", e.target.value)} className="bg-white/5 border-white/10 text-white h-8 text-sm" /></div>
                  <div className="space-y-1 col-span-2"><Label className="text-slate-400 text-xs">Href</Label><Input value={l.href} onChange={(e) => u(l.id, "href", e.target.value)} className="bg-white/5 border-white/10 text-white h-8 text-sm" /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {links.length === 0 && <p className="text-slate-500 text-sm">No footer links yet.</p>}
    </div>
  );
}
