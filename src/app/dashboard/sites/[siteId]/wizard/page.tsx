"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import {
  COOKIE_CATEGORIES,
  DATA_CATEGORIES,
  DEFAULT_QUESTIONNAIRE_ANSWERS,
  ENTITY_TYPES,
  JURISDICTIONS,
  PRESET_PROCESSORS,
  SERVICE_MODELS,
  type QuestionnaireAnswers,
} from "@/lib/compliance/questionnaire-schema";

const STEPS = [
  "1. Identitas Bisnis",
  "2. Regulasi & Audiens",
  "3. Data & Pemroses",
  "4. Retensi & Keamanan",
  "5. Terms & Cookie",
];

export default function QuestionnaireWizardPage() {
  const { siteId } = useParams<{ siteId: string }>();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(
    DEFAULT_QUESTIONNAIRE_ANSWERS
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/sites/${siteId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.questionnaire?.answersJson) {
          setAnswers({
            ...DEFAULT_QUESTIONNAIRE_ANSWERS,
            ...data.questionnaire.answersJson,
          });
        } else if (data.site) {
          setAnswers((prev) => ({
            ...prev,
            companyName: data.site.name,
            websiteUrl: data.site.domain.startsWith("http")
              ? data.site.domain
              : `https://${data.site.domain}`,
          }));
        }
      }
      setLoading(false);
    }
    load();
  }, [siteId]);

  function toggleArrayValue<K extends keyof QuestionnaireAnswers>(
    key: K,
    value: string
  ) {
    setAnswers((prev) => {
      const current = (prev[key] as string[]) ?? [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [key]: next };
    });
  }

  async function handleGenerate() {
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/sites/${siteId}/questionnaire`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(answers),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Gagal menyimpan kuesioner. Periksa isian Anda.");
      return;
    }
    router.push(`/dashboard/sites/${siteId}/documents`);
  }

  if (loading) {
    return <div className="p-8 text-sm text-slate-500">Memuat kuesioner...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Situs
        </Link>
        <span className="text-xs font-medium text-slate-500">
          Langkah {step + 1} dari {STEPS.length}
        </span>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
              idx === step
                ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                : idx < step
                  ? "border-slate-200 bg-white text-slate-700"
                  : "border-slate-200 bg-slate-100/70 text-slate-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Identitas Pengendali Data</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Nama Perusahaan / Bisnis
                </label>
                <input
                  value={answers.companyName}
                  onChange={(e) =>
                    setAnswers({ ...answers, companyName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Bentuk Badan Hukum
                </label>
                <select
                  value={answers.entityType}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      entityType: e.target.value as QuestionnaireAnswers["entityType"],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {ENTITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  URL Website / Aplikasi
                </label>
                <input
                  value={answers.websiteUrl}
                  onChange={(e) =>
                    setAnswers({ ...answers, websiteUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Email Kontak Privasi
                </label>
                <input
                  type="email"
                  value={answers.contactEmail}
                  onChange={(e) =>
                    setAnswers({ ...answers, contactEmail: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">
                  Alamat Fisik
                </label>
                <input
                  value={answers.physicalAddress}
                  onChange={(e) =>
                    setAnswers({ ...answers, physicalAddress: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Nama DPO / Petugas Pelindung Data (opsional)
                </label>
                <input
                  value={answers.dpoName}
                  onChange={(e) => setAnswers({ ...answers, dpoName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Tim Privasi"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Email DPO (opsional)
                </label>
                <input
                  type="email"
                  value={answers.dpoEmail}
                  onChange={(e) => setAnswers({ ...answers, dpoEmail: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="dpo@perusahaan.id"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Regulasi &amp; Target Audiens</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pilih Regulasi yang Berlaku
              </label>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {JURISDICTIONS.map((j) => {
                  const active = answers.jurisdictions.includes(j);
                  return (
                    <button
                      key={j}
                      type="button"
                      onClick={() => toggleArrayValue("jurisdictions", j)}
                      className={`flex items-center justify-between rounded-xl border p-4 text-left text-sm ${
                        active
                          ? "border-emerald-600 bg-emerald-50 font-semibold text-emerald-900"
                          : "border-slate-200 text-slate-700"
                      }`}
                    >
                      <span>
                        {j === "UU_PDP_ID"
                          ? "UU PDP Indonesia (UU No. 27/2022)"
                          : "EU GDPR (Pengguna Eropa/EEA)"}
                      </span>
                      {active && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={answers.targetsMinors}
                onChange={(e) =>
                  setAnswers({ ...answers, targetsMinors: e.target.checked })
                }
                className="h-4 w-4"
              />
              Layanan dapat digunakan oleh anak di bawah umur (menambahkan klausul UU PDP
              Pasal 25 &amp; GDPR Pasal 8)
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              Kategori Data &amp; Pemroses Pihak Ketiga
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Data Pribadi yang Dikumpulkan
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {DATA_CATEGORIES.map((cat) => {
                  const active = answers.dataCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleArrayValue("dataCategories", cat)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Pemroses Data Pihak Ketiga (SDK / Vendor)
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {PRESET_PROCESSORS.map((proc) => {
                  const active = answers.processors.includes(proc);
                  return (
                    <button
                      key={proc}
                      type="button"
                      onClick={() => toggleArrayValue("processors", proc)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      {proc}
                    </button>
                  );
                })}
              </div>
              <input
                value={answers.customProcessors}
                onChange={(e) =>
                  setAnswers({ ...answers, customProcessors: e.target.value })
                }
                placeholder="Vendor lain (pisahkan dengan koma, mis. Mailgun, Sentry)"
                className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={answers.crossBorderTransfer}
                  onChange={(e) =>
                    setAnswers({ ...answers, crossBorderTransfer: e.target.checked })
                  }
                />
                Ada transfer data lintas negara (mis. server cloud di Singapura/AS/EU)
              </label>
              {answers.crossBorderTransfer && (
                <input
                  value={answers.transferCountries}
                  onChange={(e) =>
                    setAnswers({ ...answers, transferCountries: e.target.value })
                  }
                  placeholder="Singapura, Amerika Serikat, Uni Eropa"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Retensi Data &amp; Hak Subjek Data
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Masa Retensi (Bahasa Indonesia)
              </label>
              <input
                value={answers.retentionPeriodId}
                onChange={(e) =>
                  setAnswers({ ...answers, retentionPeriodId: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Retention Period (English)
              </label>
              <input
                value={answers.retentionPeriodEn}
                onChange={(e) =>
                  setAnswers({ ...answers, retentionPeriodEn: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Email Permintaan Hak Data (DSR / Penghapusan Data)
              </label>
              <input
                type="email"
                value={answers.dsrChannelEmail}
                onChange={(e) =>
                  setAnswers({ ...answers, dsrChannelEmail: e.target.value })
                }
                placeholder="Kosongkan untuk menggunakan email DPO / kontak"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Terms of Service &amp; Kategori Cookie
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Model Layanan
                </label>
                <select
                  value={answers.serviceModel}
                  onChange={(e) =>
                    setAnswers({
                      ...answers,
                      serviceModel: e.target.value as QuestionnaireAnswers["serviceModel"],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {SERVICE_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Hukum yang Berlaku (Governing Law)
                </label>
                <input
                  value={answers.governingLaw}
                  onChange={(e) =>
                    setAnswers({ ...answers, governingLaw: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={answers.hasPaidPlans}
                  onChange={(e) =>
                    setAnswers({ ...answers, hasPaidPlans: e.target.checked })
                  }
                />
                Memiliki paket berbayar / transaksi
              </label>
              {answers.hasPaidPlans && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-slate-600">Batas refund (hari):</span>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={answers.refundPolicyDays}
                    onChange={(e) =>
                      setAnswers({
                        ...answers,
                        refundPolicyDays: Number(e.target.value) || 0,
                      })
                    }
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Kategori Cookie yang Digunakan
              </label>
              <div className="mt-2 flex gap-2">
                {COOKIE_CATEGORIES.map((c) => {
                  const active = answers.cookieCategories.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={c === "necessary"}
                      onClick={() => toggleArrayValue("cookieCategories", c)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
          >
            Sebelumnya
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Lanjut
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleGenerate}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? "Menyusun Dokumen..." : "Generate & Publish Dokumen Legal"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
