"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, Trash2, Plus, CheckCircle } from "lucide-react";

interface Project { id: string; title: string; description: string; imageUrl: string; link: string; tags: string; featured: boolean; order: number; }

const parseJSON = (s: string) => { try { return JSON.parse(s).join(", "); } catch { return ""; } };

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [n, setN] = useState({ title: "", description: "", imageUrl: "", link: "", tags: "", featured: false });
  const [adding, setAdding] = useState(false);

  const load = () => { fetch("/api/projects").then((r) => r.json()).then((d) => setProjects(Array.isArray(d) ? d : [])).catch(() => {}).finally(() => setLoading(false)); };
  useEffect(() => { load(); }, []);

  const updateProject = async (p: Project) => {
    setSaving(p.id);
    try { await fetch("/api/projects", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, title: p.title, description: p.description, imageUrl: p.imageUrl, link: p.link, tags: typeof p.tags === "string" && p.tags.startsWith("[") ? p.tags : JSON.stringify(p.tags.split(",").map((x) => x.trim()).filter(Boolean)), featured: p.featured, order: p.order }) }); setSaved(p.id); setTimeout(() => setSaved(null), 2000); } catch {} finally { setSaving(null); }
  };
  const addProject = async () => {
    if (!n.title) return; setAdding(true);
    try { await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...n, tags: JSON.stringify(n.tags.split(",").map((x) => x.trim()).filter(Boolean)), order: projects.length }) }); setN({ title: "", description: "", imageUrl: "", link: "", tags: "", featured: false }); load(); } catch {} finally { setAdding(false); }
  };
  const deleteProject = async (id: string) => { if (!confirm("Delete?")) return; await fetch(`/api/projects/${id}`, { method: "DELETE" }); setProjects((p) => p.filter((x) => x.id !== id)); };
  const u = (id: string, field: string, value: string | boolean) => { setProjects((p) => p.map((x) => x.id === id ? { ...x, [field]: value } : x)); };

  if (loading) return <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 bg-white/5 rounded-xl animate-pulse" />)}</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="text-2xl font-bold text-white">Projects</h1><p className="text-sm text-slate-400 mt-1">Manage portfolio projects</p></div>

      <div className="bg-[#0a1120] border border-[#a0c000]/20 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Add New Project</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Title</Label><Input value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Description</Label><Textarea value={n.description} onChange={(e) => setN({ ...n, description: e.target.value })} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2 col-span-2"><Label className="text-slate-300">Image URL</Label><Input value={n.imageUrl} onChange={(e) => setN({ ...n, imageUrl: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Link</Label><Input value={n.link} onChange={(e) => setN({ ...n, link: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
          <div className="space-y-2"><Label className="text-slate-300">Tags (comma sep)</Label><Input value={n.tags} onChange={(e) => setN({ ...n, tags: e.target.value })} className="bg-white/5 border-white/10 text-white" /></div>
        </div>
        <Button onClick={addProject} disabled={adding || !n.title} className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] text-[#04080f] font-bold"><Plus size={14} className="mr-1" /> {adding ? "Adding..." : "Add Project"}</Button>
      </div>

      {projects.map((p, i) => (
        <div key={p.id} className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">Project {i + 1}: {p.title}</h2>
            <div className="flex gap-2">
              <Button onClick={() => updateProject(p)} disabled={saving === p.id} size="sm" className="bg-[#a0c000] text-[#04080f] font-bold">{saved === p.id ? <CheckCircle size={14} /> : <Save size={14} className="mr-1" />} {saving === p.id ? "Saving..." : saved === p.id ? "Saved!" : "Save"}</Button>
              <Button onClick={() => deleteProject(p.id)} size="sm" variant="outline" className="border-red-500/20 text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Title</Label><Input value={p.title} onChange={(e) => u(p.id, "title", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Description</Label><Textarea value={p.description} onChange={(e) => u(p.id, "description", e.target.value)} rows={3} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2 col-span-2"><Label className="text-slate-300">Image URL</Label><Input value={p.imageUrl} onChange={(e) => u(p.id, "imageUrl", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Link</Label><Input value={p.link} onChange={(e) => u(p.id, "link", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
            <div className="space-y-2"><Label className="text-slate-300">Tags</Label><Input value={parseJSON(p.tags)} onChange={(e) => u(p.id, "tags", e.target.value)} className="bg-white/5 border-white/10 text-white" /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
