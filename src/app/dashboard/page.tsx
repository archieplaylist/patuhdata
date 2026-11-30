"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Globe,
  FileText,
  Cookie,
  Wand2,
  ExternalLink,
  RefreshCw,
} from "lucide-react";

interface SiteItem {
  id: string;
  name: string;
  slug: string;
  publicKey: string;
  domain: string;
  autoPublishUpdates: boolean;
  defaultLocale: "id" | "en";
}

export default function DashboardPage() {
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [maxSites, setMaxSites] = useState(1);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [autoPublish, setAutoPublish] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function fetchSites() {
    setLoading(true);
    const res = await fetch("/api/sites");
    if (res.ok) {
      const data = await res.json();
      setSites(data.sites ?? []);
      setPlan(data.plan ?? "free");
      setMaxSites(data.entitlements?.maxSites ?? 1);
    }
    setLoading(false);
  }

  useEffect(() => {
    fetchSites();
  }, []);

  async function handleCreateSite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    const res = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        domain,
        autoPublishUpdates: autoPublish,
        defaultLocale: "id",
      }),
    });
    const data = await res.json();
    setCreating(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal membuat situs");
      return;
    }
    setName("");
    setDomain("");
    setShowCreate(false);
    fetchSites();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Situs &amp; Aplikasi Anda</h1>
          <p className="text-sm text-slate-500">
            Paket aktif:{" "}
            <span className="font-semibold uppercase text-emerald-700">{plan}</span> (
            {sites.length}/{maxSites} situs)
          </p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Tambah Situs Baru
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateSite}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="font-semibold text-slate-900">Daftarkan Situs / Aplikasi</h2>
          {error && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Nama Produk / Situs
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="TokoKita App"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Domain</label>
              <input
                required
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="https://tokokita.id"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(e) => setAutoPublish(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Aktifkan Auto-Publish saat ada pembaruan klausul UU PDP / GDPR (disarankan)
          </label>
          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              disabled={creating}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {creating ? "Menyimpan..." : "Simpan Situs"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Memuat daftar situs...
        </div>
      ) : sites.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Globe className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-semibold text-slate-900">Belum ada situs terdaftar</h3>
          <p className="mt-1 text-sm text-slate-500">
            Tambahkan situs pertama Anda lalu isi kuesioner 5 menit untuk menghasilkan
            Privacy Policy, Terms of Service, dan Cookie Banner.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {sites.map((site) => (
            <div
              key={site.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{site.name}</h3>
                  <p className="text-xs text-slate-500">{site.domain}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  <RefreshCw className="h-3 w-3" />
                  {site.autoPublishUpdates ? "Auto-Update" : "Review Manual"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <Link
                  href={`/dashboard/sites/${site.id}/wizard`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  Kuesioner
                </Link>
                <Link
                  href={`/dashboard/sites/${site.id}/documents`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Dokumen &amp; Embed
                </Link>
                <Link
                  href={`/dashboard/sites/${site.id}/cookies`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Cookie className="h-3.5 w-3.5" />
                  Cookie Banner &amp; Log
                </Link>
                <Link
                  href={`/p/${site.slug}/privacy`}
                  target="_blank"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Hosted Page
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
