"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  AlertTriangle,
  Printer,
} from "lucide-react";
import type { DiffChangeSummary, DocType } from "@/db/schema";

interface SnapshotRow {
  id: string;
  docType: DocType;
  versionNumber: string;
  status: "published" | "pending_review" | "archived";
  regulationVersionHash: string;
  contentIdHtml: string;
  contentEnHtml: string;
  diffSummaryJson: DiffChangeSummary | null;
  publishedAt: string | null;
  createdAt: string;
}

interface SiteDetail {
  id: string;
  name: string;
  slug: string;
  publicKey: string;
  autoPublishUpdates: boolean;
}

export default function SiteDocumentsPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const [site, setSite] = useState<SiteDetail | null>(null);
  const [snapshots, setSnapshots] = useState<SnapshotRow[]>([]);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [docType, setDocType] = useState<DocType>("privacy");
  const [lang, setLang] = useState<"id" | "en">("id");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  async function loadData() {
    setLoading(true);
    const res = await fetch(`/api/sites/${siteId}`);
    if (res.ok) {
      const data = await res.json();
      setSite(data.site);
      setSnapshots(data.snapshots ?? []);
      setPlan(data.plan ?? "free");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, [siteId]);

  const docSnapshots = useMemo(
    () => snapshots.filter((s) => s.docType === docType),
    [snapshots, docType]
  );

  const published = docSnapshots.find((s) => s.status === "published");
  const pending = docSnapshots.find((s) => s.status === "pending_review");

  async function copyText(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  async function handleApprove(snapshotId: string) {
    setApproving(true);
    const res = await fetch(
      `/api/sites/${siteId}/snapshots/${snapshotId}/approve`,
      { method: "POST" }
    );
    setApproving(false);
    if (res.ok) {
      loadData();
    }
  }

  async function toggleAutoPublish() {
    if (!site) return;
    const next = !site.autoPublishUpdates;
    const res = await fetch(`/api/sites/${siteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autoPublishUpdates: next }),
    });
    if (res.ok) {
      setSite({ ...site, autoPublishUpdates: next });
    }
  }

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Memuat dokumen...</div>;
  }

  if (!site) {
    return <div className="p-8 text-sm text-red-600">Situs tidak ditemukan.</div>;
  }

  const hostedUrl = `${origin}/p/${site.slug}/${docType}?lang=${lang}`;
  const jsEmbedSnippet = `<div data-patuh-doc="${docType}" data-site="${site.publicKey}" data-lang="${lang}"></div>\n<script src="${origin}/embed.js" async></script>`;
  const iframeSnippet = `<iframe src="${origin}/embed/${site.publicKey}/${docType}?lang=${lang}" style="width:100%;min-height:680px;border:0;" title="${docType}"></iframe>`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Situs
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Dokumen Legal &amp; Embed — {site.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleAutoPublish}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Mode Regulasi:{" "}
            <strong className="text-emerald-700">
              {site.autoPublishUpdates ? "Auto-Publish" : "Manual Review"}
            </strong>
          </button>
          <Link
            href={`/dashboard/sites/${siteId}/wizard`}
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Edit Kuesioner
          </Link>
        </div>
      </div>

      {/* Pending Regulatory Update Banner */}
      {pending && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 text-amber-600" />
              <div>
                <h3 className="font-bold text-amber-950">
                  Pembaruan Regulasi Menunggu Persetujuan (v{pending.versionNumber})
                </h3>
                <p className="mt-1 text-sm text-amber-900">
                  {pending.diffSummaryJson?.changelog ??
                    "Ada perubahan klausul regulasi baru."}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleApprove(pending.id)}
              disabled={approving}
              className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {approving ? "Menerbitkan..." : "Setujui & Publish Live"}
            </button>
          </div>
          {pending.diffSummaryJson?.patchId && (
            <pre className="mt-4 max-h-60 overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
              {lang === "en"
                ? pending.diffSummaryJson.patchEn
                : pending.diffSummaryJson.patchId}
            </pre>
          )}
        </div>
      )}

      {/* DocType & Locale Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          {(
            [
              { id: "privacy", label: "Privacy Policy" },
              { id: "terms", label: "Terms of Service" },
              { id: "cookies", label: "Cookie Policy" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setDocType(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                docType === tab.id
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 text-xs">
          <button
            onClick={() => setLang("id")}
            className={`rounded-md px-3 py-1 font-semibold ${
              lang === "id" ? "bg-emerald-600 text-white" : "text-slate-600"
            }`}
          >
            Bahasa Indonesia
          </button>
          <button
            onClick={() => setLang("en")}
            className={`rounded-md px-3 py-1 font-semibold ${
              lang === "en" ? "bg-emerald-600 text-white" : "text-slate-600"
            }`}
          >
            English
          </button>
        </div>
      </div>

      {!published ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-600">
            Dokumen belum dibuat. Lengkapi kuesioner kepatuhan terlebih dahulu.
          </p>
          <Link
            href={`/dashboard/sites/${siteId}/wizard`}
            className="mt-4 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Isi Kuesioner Sekarang
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Document Preview */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 text-xs text-slate-500">
              <span>
                Versi Aktif: <strong className="text-slate-900">v{published.versionNumber}</strong>{" "}
                &middot; Hash: <code>{published.regulationVersionHash}</code>
              </span>
              <a
                href={hostedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
              >
                Buka Hosted Page <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div
              className="legal-prose max-w-none"
              dangerouslySetInnerHTML={{
                __html:
                  lang === "en" ? published.contentEnHtml : published.contentIdHtml,
              }}
            />
          </div>

          {/* Embed & Export Sidebar */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="font-bold text-slate-900">1. Hosted URL Publik</h3>
              <p className="mt-1 text-xs text-slate-500">
                Otomatis terbarui setiap kali regulasi berubah.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  readOnly
                  value={hostedUrl}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                />
                <button
                  onClick={() => copyText("url", hostedUrl)}
                  className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
                >
                  {copiedKey === "url" ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-slate-600" />
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">2. JS Embed Auto-Update</h3>
                <button
                  onClick={() => copyText("js", jsEmbedSnippet)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
                >
                  {copiedKey === "js" ? "Disalin!" : "Salin"}
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-[11px] text-emerald-300">
                {jsEmbedSnippet}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900">3. iframe Embed</h3>
                <button
                  onClick={() => copyText("iframe", iframeSnippet)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
                >
                  {copiedKey === "iframe" ? "Disalin!" : "Salin"}
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-3 text-[11px] text-sky-300">
                {iframeSnippet}
              </pre>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="font-bold text-slate-900">4. Ekspor Statis (Pro)</h3>
              {plan !== "pro" ? (
                <p className="mt-2 text-xs text-slate-500">
                  Upgrade ke{" "}
                  <Link href="/dashboard/billing" className="font-semibold text-emerald-700 underline">
                    Paket Pro
                  </Link>{" "}
                  untuk mengunduh HTML, Markdown, dan PDF siap cetak.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`/api/sites/${siteId}/export?docType=${docType}&lang=${lang}&format=html`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" /> HTML
                  </a>
                  <a
                    href={`/api/sites/${siteId}/export?docType=${docType}&lang=${lang}&format=md`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" /> Markdown
                  </a>
                  <a
                    href={`/api/sites/${siteId}/export?docType=${docType}&lang=${lang}&format=print`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
