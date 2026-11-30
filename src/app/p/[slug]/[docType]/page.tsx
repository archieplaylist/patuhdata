import { notFound } from "next/navigation";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { documentSnapshots, sites, type DocType } from "@/db/schema";

const VALID_DOC_TYPES: DocType[] = ["privacy", "terms", "cookies"];

export default async function HostedLegalPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; docType: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { slug, docType } = await params;
  const { lang } = await searchParams;

  if (!VALID_DOC_TYPES.includes(docType as DocType)) {
    notFound();
  }

  const site = await db.query.sites.findFirst({
    where: eq(sites.slug, slug),
  });
  if (!site) notFound();

  const snapshot = await db.query.documentSnapshots.findFirst({
    where: and(
      eq(documentSnapshots.siteId, site.id),
      eq(documentSnapshots.docType, docType as DocType),
      eq(documentSnapshots.status, "published")
    ),
    orderBy: [desc(documentSnapshots.createdAt)],
  });

  if (!snapshot) notFound();

  const activeLang = lang === "en" || lang === "id" ? lang : site.defaultLocale;
  const html = activeLang === "en" ? snapshot.contentEnHtml : snapshot.contentIdHtml;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 shadow-xs sm:p-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700">
              v{snapshot.versionNumber}
            </span>
            <span>Auto-updated via PatuhData</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/p/${slug}/${docType}?lang=id`}
              className={`rounded px-2 py-1 font-semibold ${
                activeLang === "id" ? "bg-slate-900 text-white" : "hover:bg-slate-100"
              }`}
            >
              ID
            </Link>
            <Link
              href={`/p/${slug}/${docType}?lang=en`}
              className={`rounded px-2 py-1 font-semibold ${
                activeLang === "en" ? "bg-slate-900 text-white" : "hover:bg-slate-100"
              }`}
            >
              EN
            </Link>
          </div>
        </div>

        <div
          className="legal-prose max-w-none"
          dangerouslySetInnerHTML={{ __html: html }}
        />

        {site.consentConfigJson?.showPoweredBy !== false && (
          <footer className="mt-10 flex items-center justify-between border-t border-slate-100 pt-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Powered by PatuhData (UU PDP &amp; GDPR)
            </span>
            <code>Hash: {snapshot.regulationVersionHash}</code>
          </footer>
        )}
      </article>
    </div>
  );
}
