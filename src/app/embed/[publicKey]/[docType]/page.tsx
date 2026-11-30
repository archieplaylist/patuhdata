import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documentSnapshots, sites, type DocType } from "@/db/schema";

const VALID_DOC_TYPES: DocType[] = ["privacy", "terms", "cookies"];

export default async function IframeEmbedPage({
  params,
  searchParams,
}: {
  params: Promise<{ publicKey: string; docType: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { publicKey, docType } = await params;
  const { lang } = await searchParams;

  if (!VALID_DOC_TYPES.includes(docType as DocType)) {
    notFound();
  }

  const site = await db.query.sites.findFirst({
    where: eq(sites.publicKey, publicKey),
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
    <div className="bg-white p-6">
      <div
        className="legal-prose max-w-none"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              function postHeight() {
                window.parent.postMessage({ type: "PATUH_EMBED_HEIGHT", height: document.body.scrollHeight }, "*");
              }
              window.addEventListener("load", postHeight);
              window.addEventListener("resize", postHeight);
              setTimeout(postHeight, 250);
            })();
          `,
        }}
      />
    </div>
  );
}
