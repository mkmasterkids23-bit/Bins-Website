"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Trash2,
  Upload,
  FileDown,
  Download as DownloadIcon,
  X,
} from "lucide-react";

interface DownloadItem {
  id: string;
  title: string;
  description: string;
  fileName: string;
  fileSize: number;
  downloadCount: number;
  createdAt: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function DownloadsPage() {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDownloads = async () => {
    try {
      const res = await fetch("/api/downloads");
      const data = await res.json();
      setDownloads(Array.isArray(data) ? data : []);
    } catch {
      /* empty */
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDownloads();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file || !title) return;
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      formData.append("file", file);
      await fetch("/api/downloads", {
        method: "POST",
        body: formData,
      });
      setTitle("");
      setDescription("");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      loadDownloads();
    } catch {
      /* empty */
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this download?")) return;
    try {
      await fetch(`/api/downloads/${id}`, { method: "DELETE" });
      loadDownloads();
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
      <div>
        <h1 className="text-2xl font-bold text-white">Downloads</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage downloadable files for your site
        </p>
      </div>

      <div
        className={`bg-[#0a1120] border rounded-xl p-6 space-y-4 transition-colors ${
          dragOver
            ? "border-[#a0c000]/50 bg-[#a0c000]/5"
            : "border-white/5"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <h2 className="text-sm font-semibold text-[#a0c000] uppercase tracking-wider">
          Upload New File
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-slate-300">Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Company Brochure 2024"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-300">File</Label>
            <div
              className="flex items-center gap-3 border border-dashed border-white/10 rounded-lg px-4 py-3 cursor-pointer hover:border-[#a0c000]/30 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-4 h-4 text-slate-500" />
              <span className="text-sm text-slate-400 truncate flex-1">
                {file ? file.name : "Drop file here or click to browse"}
              </span>
              {file && (
                <span className="text-xs text-slate-500 flex-shrink-0">
                  {formatFileSize(file.size)}
                </span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label className="text-slate-300">Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Brief description of the file"
              className="bg-white/5 border-white/10 text-white"
            />
          </div>
        </div>
        <Button
          onClick={handleUpload}
          disabled={saving || !title || !file}
          className="bg-gradient-to-r from-[#a0c000] to-[#7a9a00] hover:from-[#c0e000] hover:to-[#a0c000] text-[#04080f] font-bold"
        >
          <Plus className="w-4 h-4 mr-2" />
          {saving ? "Uploading..." : "Upload File"}
        </Button>
      </div>

      <div className="space-y-2">
        {downloads.length === 0 && (
          <p className="text-slate-500 text-center py-10">
            No downloads yet. Upload your first file above.
          </p>
        )}
        {downloads.map((d) => (
          <div
            key={d.id}
            className="bg-[#0a1120] border border-white/5 rounded-xl px-4 py-3 hover:border-[#a0c000]/20 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#a0c000]/10 flex items-center justify-center flex-shrink-0">
                <FileDown className="w-5 h-5 text-[#a0c000]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {d.title}
                </div>
                {d.description && (
                  <div className="text-xs text-slate-500 truncate mt-0.5">
                    {d.description}
                  </div>
                )}
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[10px] text-slate-600">
                    {d.fileName}
                  </span>
                  {d.fileSize > 0 && (
                    <span className="text-[10px] text-slate-600">
                      {formatFileSize(d.fileSize)}
                    </span>
                  )}
                  <span className="text-[10px] text-slate-600 flex items-center gap-1">
                    <DownloadIcon className="w-2.5 h-2.5" />
                    {d.downloadCount ?? 0}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleDelete(d.id)}
                  className="text-red-400 hover:text-red-300 p-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
