"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Scale, Send, ArrowLeft, CheckCircle2 } from "lucide-react";

interface ClauseRow {
  templateId: string;
  key: string;
  docType: string;
  legalCitation: string;
  version: number;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  changelog: string;
}

export default function AdminClausesPage() {
  const [clauses, setClauses] = useState<ClauseRow[]>([]);
  const [selected, setSelected] = useState<ClauseRow | null>(null);
  const [changelog, setChangelog] = useState("");
  const [severity, setSeverity] = useState<"minor_regulatory" | "major_regulatory">(
    "minor_regulatory"
  );
  const [publishing, setPublishing] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  async function loadClauses() {
    const res = await fetch("/api/admin/clauses");
    if (res.ok) {
      const data = await res.json();
      setClauses(data.clauses ?? []);
      if (!selected && data.clauses?.length > 0) {
        setSelected(data.clauses[0]);
      }
    }
  }

  useEffect(() => {
    loadClauses();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setPublishing(true);
    setResultMsg(null);
    const res = await fetch("/api/admin/clauses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clauseTemplateId: selected.templateId,
        titleId: selected.titleId,
        titleEn: selected.titleEn,
        bodyId: selected.bodyId,
        bodyEn: selected.bodyEn,
        changelog: changelog || "Pembaruan regulasi UU PDP / GDPR",
        severity,
      }),
    });
    const data = await res.json();
    setPublishing(false);
    if (res.ok) {
      setResultMsg(
        `Versi klausul v${data.version} diterbitkan! Situs terdampak: ${data.propagation.affectedSites} (Auto-Publish: ${data.propagation.autoPublished}, Antrean Review: ${data.propagation.queuedForReview}).`
      );
      setChangelog("");
      loadClauses();
    } else {
      setResultMsg(data.error ?? "Gagal menerbitkan pembaruan.");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Dashboard
            </Link>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <Scale className="h-6 w-6 text-emerald-600" />
              Compliance Admin — Mesin Klausul &amp; Auto-Update Regulasi
            </h1>
          </div>
        </div>

        {resultMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            {resultMsg}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Clause List */}
          <div className="max-h-[75vh] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Daftar Klausul Aktif ({clauses.length})
            </h2>
            {clauses.map((c) => (
              <button
                key={c.templateId}
                onClick={() => setSelected(c)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  selected?.templateId === c.templateId
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-100 bg-slate-50 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] opacity-75">
                  <span className="uppercase">{c.docType}</span>
                  <span>v{c.version}</span>
                </div>
                <div className="mt-1 text-xs font-semibold">{c.titleId}</div>
                <div className="mt-0.5 truncate text-[11px] opacity-70">{c.key}</div>
              </button>
            ))}
          </div>

          {/* Editor */}
          {selected && (
            <form
              onSubmit={handlePublish}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs text-emerald-700">{selected.key}</span>
                  <p className="text-xs text-slate-500">{selected.legalCitation}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold">
                  Versi saat ini: v{selected.version}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Judul (ID)
                  </label>
                  <input
                    value={selected.titleId}
                    onChange={(e) =>
                      setSelected({ ...selected, titleId: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Title (EN)
                  </label>
                  <input
                    value={selected.titleEn}
                    onChange={(e) =>
                      setSelected({ ...selected, titleEn: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Isi Klausul Markdown (ID)
                </label>
                <textarea
                  rows={6}
                  value={selected.bodyId}
                  onChange={(e) => setSelected({ ...selected, bodyId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Clause Body Markdown (EN)
                </label>
                <textarea
                  rows={6}
                  value={selected.bodyEn}
                  onChange={(e) => setSelected({ ...selected, bodyEn: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Catatan Perubahan (Changelog Regulasi)
                  </label>
                  <input
                    required
                    value={changelog}
                    onChange={(e) => setChangelog(e.target.value)}
                    placeholder="Contoh: Penyesuaian PP Pelaksana UU PDP terkait notifikasi 3x24 jam"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Tingkat Perubahan
                  </label>
                  <select
                    value={severity}
                    onChange={(e) =>
                      setSeverity(
                        e.target.value as "minor_regulatory" | "major_regulatory"
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="minor_regulatory">Minor Regulatory</option>
                    <option value="major_regulatory">Major Regulatory</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {publishing
                  ? "Menyebarkan Pembaruan..."
                  : "Publish Versi Baru & Propagasi ke Semua Situs Terdampak"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
