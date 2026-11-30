"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Copy, Check, Download, Save } from "lucide-react";
import {
  DEFAULT_CONSENT_CONFIG,
  type ConsentBannerConfig,
  type ConsentCategoriesChoice,
} from "@/db/schema";

interface ConsentLogItem {
  id: string;
  visitorHash: string;
  policyVersion: string;
  locale: string;
  categoriesJson: ConsentCategoriesChoice;
  createdAt: string;
}

export default function SiteCookiesPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const [publicKey, setPublicKey] = useState("");
  const [siteName, setSiteName] = useState("");
  const [config, setConfig] = useState<ConsentBannerConfig>(DEFAULT_CONSENT_CONFIG);
  const [logs, setLogs] = useState<ConsentLogItem[]>([]);
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/sites/${siteId}`);
      if (res.ok) {
        const data = await res.json();
        setSiteName(data.site.name);
        setPublicKey(data.site.publicKey);
        setConfig({ ...DEFAULT_CONSENT_CONFIG, ...data.site.consentConfigJson });
        setLogs(data.consentLogs ?? []);
        setPlan(data.plan ?? "free");
      }
    }
    load();
  }, [siteId]);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    const res = await fetch(`/api/sites/${siteId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentConfigJson: config }),
    });
    setSaving(false);
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  }

  const scriptTag = `<script src="${origin}/consent.js" data-site-key="${publicKey}" async></script>`;
  const blockingExample = `<!-- Contoh skrip analitik yang diblokir sampai pengunjung menyetujui -->
<script type="text/plain" data-consent-category="analytics">
  console.log("Analytics aktif setelah persetujuan cookie!");
</script>`;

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
            Cookie Consent Banner &amp; Audit Log — {siteName}
          </h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Menyimpan..." : saved ? "Tersimpan!" : "Simpan Konfigurasi"}
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Customizer */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="font-bold text-slate-900">Kustomisasi Banner</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">Posisi</label>
              <select
                value={config.position}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    position: e.target.value as ConsentBannerConfig["position"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="bottom-bar">Bottom Bar</option>
                <option value="bottom-left">Bottom Left Card</option>
                <option value="bottom-right">Bottom Right Card</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Tema</label>
              <select
                value={config.theme}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    theme: e.target.value as ConsentBannerConfig["theme"],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Warna Aksen
              </label>
              <input
                type="color"
                value={config.accentColor}
                onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-slate-300 p-1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Bahasa Default
              </label>
              <select
                value={config.defaultLocale}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    defaultLocale: e.target.value as "id" | "en",
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600">
              Judul Banner (ID)
            </label>
            <input
              value={config.titleId}
              onChange={(e) => setConfig({ ...config, titleId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Deskripsi (ID)
            </label>
            <textarea
              rows={2}
              value={config.descriptionId}
              onChange={(e) => setConfig({ ...config, descriptionId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Banner Title (EN)
            </label>
            <input
              value={config.titleEn}
              onChange={(e) => setConfig({ ...config, titleEn: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Embed Code & Live Preview */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Pasang Script Consent Banner</h2>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(scriptTag);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Disalin!" : "Salin Script"}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-3.5 text-xs text-emerald-300">
              {scriptTag}
            </pre>
            <p className="mt-3 text-xs font-semibold text-slate-700">
              Declarative Script Blocking:
            </p>
            <pre className="mt-1.5 overflow-x-auto rounded-xl bg-slate-950 p-3.5 text-[11px] text-sky-300">
              {blockingExample}
            </pre>
          </div>

          {/* Visual Preview */}
          <div
            className={`rounded-2xl border p-5 shadow-sm ${
              config.theme === "dark"
                ? "border-slate-700 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wider opacity-60">
              Live Preview ({config.defaultLocale.toUpperCase()})
            </div>
            <h3 className="mt-2 font-bold">
              {config.defaultLocale === "en" ? config.titleEn : config.titleId}
            </h3>
            <p className="mt-1 text-xs opacity-80">
              {config.defaultLocale === "en"
                ? config.descriptionEn
                : config.descriptionId}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span
                style={{ backgroundColor: config.accentColor }}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
              >
                {config.defaultLocale === "en" ? "Accept All" : "Terima Semua"}
              </span>
              <span className="rounded-lg border border-current/20 px-3 py-1.5 text-xs font-medium">
                {config.defaultLocale === "en" ? "Reject Non-Essential" : "Tolak Non-Esensial"}
              </span>
              <span className="rounded-lg px-2 py-1.5 text-xs underline opacity-80">
                {config.defaultLocale === "en" ? "Preferences" : "Atur Preferensi"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Consent Audit Log Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900">
              Consent Audit Log (UU PDP Pasal 20 / GDPR Art. 7)
            </h2>
            <p className="text-xs text-slate-500">
              Catatan teranonimisasi persetujuan cookie dari pengunjung situs Anda.
            </p>
          </div>
          {plan === "pro" ? (
            <a
              href={`/api/sites/${siteId}/consent-logs/csv`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </a>
          ) : (
            <Link
              href="/dashboard/billing"
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Upgrade Pro untuk Ekspor CSV
            </Link>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-4">Waktu</th>
                <th className="py-2 pr-4">Visitor Hash</th>
                <th className="py-2 pr-4">Versi Kebijakan</th>
                <th className="py-2 pr-4">Analytics</th>
                <th className="py-2 pr-4">Marketing</th>
                <th className="py-2">Bahasa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    Belum ada log persetujuan cookie yang masuk.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 text-slate-700">
                      {new Date(log.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-slate-600">
                      {log.visitorHash.slice(0, 14)}…
                    </td>
                    <td className="py-2.5 pr-4">v{log.policyVersion}</td>
                    <td className="py-2.5 pr-4">
                      {log.categoriesJson.analytics ? "Ya" : "Tidak"}
                    </td>
                    <td className="py-2.5 pr-4">
                      {log.categoriesJson.marketing ? "Ya" : "Tidak"}
                    </td>
                    <td className="py-2.5 uppercase">{log.locale}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
