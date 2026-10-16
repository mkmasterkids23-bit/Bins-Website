"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, CheckCircle } from "lucide-react";

interface Settings {
  siteName: string;
  siteTagline: string;
  logoUrl: string;
  faviconUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCta: string;
  metaTitle: string;
  metaDescription: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  linkedinUrl: string;
  instagramUrl: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({
    siteName: "",
    siteTagline: "",
    logoUrl: "",
    faviconUrl: "",
    heroTitle: "",
    heroSubtitle: "",
    heroCta: "",
    metaTitle: "",
    metaDescription: "",
    email: "",
    phone: "",
    whatsappNumber: "",
    linkedinUrl: "",
    instagramUrl: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setSettings({
          siteName: data.siteName || "",
          siteTagline: data.siteTagline || "",
          logoUrl: data.logoUrl || "",
          faviconUrl: data.faviconUrl || "",
          heroTitle: data.heroTitle || "",
          heroSubtitle: data.heroSubtitle || "",
          heroCta: data.heroCta || "",
          metaTitle: data.metaTitle || "",
          metaDescription: data.metaDescription || "",
          email: data.email || "",
          phone: data.phone || "",
          whatsappNumber: data.whatsappNumber || "",
          linkedinUrl: data.linkedinUrl || "",
          instagramUrl: data.instagramUrl || "",
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const update = (key: keyof Settings, value: string) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-10 bg-white/5 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Site Settings</h1>
          <p className="text-sm text-slate-400 mt-1">
            Configure your site content and metadata
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"
        >
          {saved ? (
            <CheckCircle size={16} className="mr-2" />
          ) : (
            <Save size={16} className="mr-2" />
          )}
          {saving ? "Saving..." : saved ? "Saved!" : "Save Changes"}
        </Button>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          General
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Site Name</Label>
            <Input
              value={settings.siteName}
              onChange={(e) => update("siteName", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Tagline</Label>
            <Input
              value={settings.siteTagline}
              onChange={(e) => update("siteTagline", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Logo URL</Label>
            <Input
              value={settings.logoUrl}
              onChange={(e) => update("logoUrl", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Favicon URL</Label>
            <Input
              value={settings.faviconUrl}
              onChange={(e) => update("faviconUrl", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          Hero Section
        </h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Hero Title</Label>
            <Input
              value={settings.heroTitle}
              onChange={(e) => update("heroTitle", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Hero Subtitle</Label>
            <Textarea
              value={settings.heroSubtitle}
              onChange={(e) => update("heroSubtitle", e.target.value)}
              rows={3}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Hero CTA</Label>
            <Input
              value={settings.heroCta}
              onChange={(e) => update("heroCta", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          SEO & Meta
        </h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Meta Title</Label>
            <Input
              value={settings.metaTitle}
              onChange={(e) => update("metaTitle", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Meta Description</Label>
            <Textarea
              value={settings.metaDescription}
              onChange={(e) => update("metaDescription", e.target.value)}
              rows={2}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
      </div>

      <div className="bg-[#0a1120] border border-white/5 rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          Contact & Social
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Email</Label>
            <Input
              value={settings.email}
              onChange={(e) => update("email", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Phone</Label>
            <Input
              value={settings.phone}
              onChange={(e) => update("phone", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">WhatsApp Number</Label>
            <Input
              value={settings.whatsappNumber}
              onChange={(e) => update("whatsappNumber", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">LinkedIn URL</Label>
            <Input
              value={settings.linkedinUrl}
              onChange={(e) => update("linkedinUrl", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">Instagram URL</Label>
            <Input
              value={settings.instagramUrl}
              onChange={(e) => update("instagramUrl", e.target.value)}
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
