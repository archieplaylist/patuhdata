"use client";

import { useEffect, useState } from "react";
import { Check, Sparkles } from "lucide-react";

export default function BillingPage() {
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetch("/api/billing")
      .then((r) => r.json())
      .then((d) => {
        setPlan(d.plan ?? "free");
        setLoading(false);
      });
  }, []);

  async function switchPlan(target: "free" | "pro") {
    setUpdating(true);
    const res = await fetch("/api/billing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan: target }),
    });
    if (res.ok) {
      const data = await res.json();
      setPlan(data.plan);
    }
    setUpdating(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Paket &amp; Billing</h1>
        <p className="text-sm text-slate-500">
          MVP menggunakan <code>MockBillingProvider</code> yang siap disambungkan ke
          Midtrans, Xendit, atau Stripe.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Free Tier */}
        <div
          className={`rounded-2xl border bg-white p-6 ${
            plan === "free" ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Free</h2>
            {plan === "free" && (
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                Aktif
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-extrabold">Rp 0</p>
          <ul className="mt-5 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> 1 Situs / Aplikasi
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Hosted Legal Page publik
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Cookie Consent Banner dasar
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Retensi log persetujuan 7 hari
            </li>
          </ul>
          {plan === "pro" && (
            <button
              disabled={updating || loading}
              onClick={() => switchPlan("free")}
              className="mt-6 w-full rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Turunkan ke Free
            </button>
          )}
        </div>

        {/* Pro Tier */}
        <div
          className={`rounded-2xl border bg-white p-6 ${
            plan === "pro"
              ? "border-emerald-600 ring-1 ring-emerald-600"
              : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-lg font-bold">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Pro Compliance
            </h2>
            {plan === "pro" && (
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                Aktif
              </span>
            )}
          </div>
          <p className="mt-2 text-3xl font-extrabold">
            Rp 149.000 <span className="text-sm font-normal text-slate-500">/ bulan</span>
          </p>
          <ul className="mt-5 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Hingga 100 Situs / Aplikasi
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Bilingual ID &amp; EN otomatis
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Live Auto-Update JS &amp; iframe Embed
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Ekspor HTML, Markdown, PDF &amp; CSV Log
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" /> Hapus branding &amp; kustom warna banner
            </li>
          </ul>
          {plan === "free" && (
            <button
              disabled={updating || loading}
              onClick={() => switchPlan("pro")}
              className="mt-6 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {updating ? "Memproses..." : "Aktifkan Pro (Mock Checkout)"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
