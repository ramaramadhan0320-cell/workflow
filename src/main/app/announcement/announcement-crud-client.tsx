"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";

export interface AnnouncementRow {
  id: number;
  title: string;
  content: string;
  status: string | null;
}

export function AnnouncementCrudClient({
  initialItems,
  isAdmin,
}: {
  initialItems: AnnouncementRow[];
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/announcement/store", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      if (res.ok) {
        setTitle("");
        setContent("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(id: number) {
    await fetch(`/announcement/approve/${id}`, { method: "POST" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <Card className="border-slate-200">
        <CardHeader className="border-b bg-slate-50/60 py-3.5">
          <CardTitle className="text-sm font-semibold">Buat Pengumuman</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleCreate} className="space-y-3">
            <Input placeholder="Judul pengumuman..." value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Input placeholder="Isi pengumuman..." value={content} onChange={(e) => setContent(e.target.value)} required />
            <Button type="submit" disabled={busy} className="gap-1.5">
              <Plus className="h-4 w-4" /> Publish
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {initialItems.map((a) => (
          <Card key={a.id} className="border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-base">{a.title}</CardTitle>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                {isAdmin && a.status !== "approved" && (
                  <Button size="sm" variant="outline" onClick={() => handleApprove(a.id)} className="gap-1">
                    <Check className="h-3.5 w-3.5" /> Approve
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">{a.content}</CardContent>
          </Card>
        ))}
        {initialItems.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">Belum ada pengumuman.</p>
        )}
      </div>
    </div>
  );
}
