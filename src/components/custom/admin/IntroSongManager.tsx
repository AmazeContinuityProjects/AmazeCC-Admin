"use client";
import React, { useEffect, useState } from "react";
import { Music, Plus, Save, Trash2, RefreshCcw } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Card, Button, Input, Textarea, Switch, Badge, Alert, SectionHeader } from "@/components/custom/admin/AdminUI";

type IntroSongRule = {
  id: string;
  enabled: boolean;
  title: string;
  src: string;
  startSeconds: number;
  registerNumbers: string[];
  applicationNumbers: string[];
};

type IntroSongConfig = {
  enabled: boolean;
  songs: IntroSongRule[];
};

const emptySong = (): IntroSongRule => ({
  id: `song-${Date.now()}`,
  enabled: true,
  title: "",
  src: "",
  startSeconds: 0,
  registerNumbers: [],
  applicationNumbers: [],
});

function toLines(list: string[]) { return (list || []).join("\n"); }
function fromLines(text: string) {
  return text.split(/[\n,]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
}

export default function IntroSongManager() {
  const [config, setConfig] = useState<IntroSongConfig>({ enabled: true, songs: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/admin/settings/intro-song");
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data?.error || "Failed to load intro song config");
      setConfig({
        enabled: data.config?.enabled !== false,
        songs: Array.isArray(data.config?.songs) ? data.config.songs.map((s: any) => ({
          id: String(s.id || `song-${Math.random()}`),
          enabled: s.enabled !== false,
          title: String(s.title || ""),
          src: String(s.src || ""),
          startSeconds: Number(s.startSeconds || 0),
          registerNumbers: Array.isArray(s.registerNumbers) ? s.registerNumbers : [],
          applicationNumbers: Array.isArray(s.applicationNumbers) ? s.applicationNumbers : [],
        })) : [],
      });
    } catch (e: any) {
      setError(e.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await apiFetch("/api/admin/settings/intro-song", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data?.error || "Failed to save");
      setConfig(data.config);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(e.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const updateSong = (idx: number, patch: Partial<IntroSongRule>) => {
    setConfig((prev) => ({
      ...prev,
      songs: prev.songs.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const removeSong = (idx: number) => {
    setConfig((prev) => ({ ...prev, songs: prev.songs.filter((_, i) => i !== idx) }));
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionHeader
        title="Intro Song Deployment"
        description="Choose which intro song plays for which students. The first matching enabled song wins, matched by register number or application number."
        breadcrumbs={[{ label: 'Admin', href: '#' }, { label: 'System', href: '#' }, { label: 'Intro Song', active: true }]}
      />

      <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Music className="w-4 h-4 text-primary" /> Song Rules
        </h4>
        <div className="flex items-center gap-2">
          <Badge variant={config.enabled ? "success" : "warning"} size="sm">{config.enabled ? "Enabled" : "Disabled"}</Badge>
          <Button variant="ghost" size="sm" onClick={load} disabled={loading}><RefreshCcw className="w-4 h-4" /></Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Configure which intro song plays for which students. The app resolves the first matching song by register number or application number and plays it once per song/user.
      </p>

      {error && <Alert variant="error">{error}</Alert>}
      {saved && <Alert variant="success">Saved.</Alert>}

      <div className="flex items-center justify-between py-2">
        <div>
          <p className="text-xs font-semibold text-foreground">Intro song feature enabled</p>
          <p className="text-[11px] text-muted-foreground">When off, no intro song is returned to clients.</p>
        </div>
        <Switch
          checked={config.enabled}
          onCheckedChange={(v: boolean) => setConfig((p) => ({ ...p, enabled: v }))}
        />
      </div>

      <div className="space-y-4">
        {config.songs.map((song, idx) => (
          <div key={song.id} className="rounded-xl border border-border/60 p-4 space-y-3 bg-muted/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Song {idx + 1}</span>
                <Badge variant={song.enabled ? "success" : "default"} size="sm">{song.enabled ? "Active" : "Off"}</Badge>
              </div>
              <Button variant="ghost" size="sm" onClick={() => removeSong(idx)} className="text-destructive"><Trash2 className="w-4 h-4" /></Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input label="Song ID (stable key)" value={song.id} onChange={(e: any) => updateSong(idx, { id: e.target.value })} placeholder="moaning-theme-v1" />
              <Input label="Title (optional)" value={song.title} onChange={(e: any) => updateSong(idx, { title: e.target.value })} placeholder="Intro Song" />
              <div className="md:col-span-2">
                <Input label="Audio source URL" value={song.src} onChange={(e: any) => updateSong(idx, { src: e.target.value })} placeholder="https://.../song.webm" />
              </div>
              <Input label="Start at (seconds)" type="number" min="0" step="1" value={String(song.startSeconds)} onChange={(e: any) => updateSong(idx, { startSeconds: Number(e.target.value || 0) })} />
              <div className="flex items-end">
                <div className="flex items-center justify-between gap-3 py-2 w-full">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Song enabled</p>
                  </div>
                  <Switch checked={song.enabled} onCheckedChange={(v: boolean) => updateSong(idx, { enabled: v })} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Register numbers (one per line or comma)</label>
                <Textarea value={toLines(song.registerNumbers)} onChange={(e: any) => updateSong(idx, { registerNumbers: fromLines(e.target.value) })} rows={4} placeholder={"25BLC1081\n25MID1139"} />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">Application numbers (one per line or comma)</label>
                <Textarea value={toLines(song.applicationNumbers)} onChange={(e: any) => updateSong(idx, { applicationNumbers: fromLines(e.target.value) })} rows={4} placeholder={"20626703\n2025001264"} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setConfig((p) => ({ ...p, songs: [...p.songs, emptySong()] }))}>
          <Plus className="w-4 h-4 mr-1" /> Add song
        </Button>
        <Button onClick={save} disabled={saving || loading}>
          <Save className="w-4 h-4 mr-1" /> {saving ? "Saving..." : "Save intro song config"}
        </Button>
      </div>
      </Card>
    </div>
  );
}
