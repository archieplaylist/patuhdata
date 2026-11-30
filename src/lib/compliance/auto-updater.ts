import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import {
  clauseTemplates,
  clauseVersions,
  complianceNotifications,
  documentSnapshots,
  questionnaires,
  sites,
  type DocType,
  type UpdateSeverity,
} from "@/db/schema";
import {
  bumpSemver,
  compileDocument,
  computeDocumentDiff,
  evaluateClauseCondition,
  type CompilableClause,
} from "./compiler";
import {
  questionnaireSchema,
  type QuestionnaireAnswers,
} from "./questionnaire-schema";

export async function getActiveCompilableClauses(
  docType?: DocType
): Promise<CompilableClause[]> {
  const rows = await db
    .select({
      templateId: clauseTemplates.id,
      key: clauseTemplates.key,
      docType: clauseTemplates.docType,
      sortOrder: clauseTemplates.sortOrder,
      condition: clauseTemplates.conditionJson,
      legalCitation: clauseTemplates.legalCitation,
      versionId: clauseVersions.id,
      version: clauseVersions.version,
      titleId: clauseVersions.titleId,
      titleEn: clauseVersions.titleEn,
      bodyId: clauseVersions.bodyId,
      bodyEn: clauseVersions.bodyEn,
    })
    .from(clauseTemplates)
    .innerJoin(
      clauseVersions,
      and(
        eq(clauseVersions.clauseTemplateId, clauseTemplates.id),
        eq(clauseVersions.isLatest, true)
      )
    )
    .where(
      docType
        ? and(
            eq(clauseTemplates.isActive, true),
            eq(clauseTemplates.docType, docType)
          )
        : eq(clauseTemplates.isActive, true)
    );

  return rows;
}

export function safeRevalidateSiteTag(publicKey: string) {
  try {
    revalidateTag(`site-doc-${publicKey}`);
  } catch {
    // Outside Next.js request lifecycle (e.g., unit tests or CLI seed)
  }
}

/**
 * Compiles and publishes all 3 legal documents (privacy, terms, cookies)
 * for a site when its questionnaire is saved or updated.
 */
export async function generateAllDocumentsForSite(
  siteId: string,
  answers: QuestionnaireAnswers,
  changelog = "Generated from compliance questionnaire"
) {
  const site = await db.query.sites.findFirst({
    where: eq(sites.id, siteId),
  });
  if (!site) {
    throw new Error("Site not found");
  }

  const allClauses = await getActiveCompilableClauses();
  const docTypes: DocType[] = ["privacy", "terms", "cookies"];
  const createdSnapshots = [];

  for (const docType of docTypes) {
    const compiled = compileDocument(docType, answers, allClauses);

    const latestPublished = await db.query.documentSnapshots.findFirst({
      where: and(
        eq(documentSnapshots.siteId, siteId),
        eq(documentSnapshots.docType, docType),
        eq(documentSnapshots.status, "published")
      ),
      orderBy: [desc(documentSnapshots.createdAt)],
    });

    const nextVersion = bumpSemver(
      latestPublished?.versionNumber,
      "minor_regulatory"
    );

    const diffSummary = latestPublished
      ? computeDocumentDiff(
          latestPublished.contentIdMd,
          compiled.contentIdMd,
          latestPublished.contentEnMd,
          compiled.contentEnMd,
          changelog
        )
      : null;

    if (latestPublished) {
      await db
        .update(documentSnapshots)
        .set({ status: "archived" })
        .where(eq(documentSnapshots.id, latestPublished.id));
    }

    const snapshotId = crypto.randomUUID();
    const [inserted] = await db
      .insert(documentSnapshots)
      .values({
        id: snapshotId,
        siteId,
        docType,
        versionNumber: nextVersion,
        status: "published",
        regulationVersionHash: compiled.regulationVersionHash,
        contentIdMd: compiled.contentIdMd,
        contentEnMd: compiled.contentEnMd,
        contentIdHtml: compiled.contentIdHtml,
        contentEnHtml: compiled.contentEnHtml,
        diffSummaryJson: diffSummary,
        publishedAt: new Date(),
      })
      .returning();

    createdSnapshots.push(inserted);
  }

  safeRevalidateSiteTag(site.publicKey);
  return createdSnapshots;
}

export interface PropagationSummary {
  affectedSites: number;
  autoPublished: number;
  queuedForReview: number;
}

/**
 * Pure decision helper used by both propagation and unit tests.
 */
export function resolvePropagationAction(autoPublishUpdates: boolean): {
  status: "published" | "pending_review";
  requiresApproval: boolean;
} {
  return autoPublishUpdates
    ? { status: "published", requiresApproval: false }
    : { status: "pending_review", requiresApproval: true };
}

/**
 * Regulatory Auto-Update Engine:
 * Publishes a new clause version and propagates it to all affected sites.
 * - Sites with autoPublishUpdates=true get immediate live updates + cache revalidation.
 * - Sites with autoPublishUpdates=false get a pending_review snapshot + diff notification.
 */
export async function publishClauseUpdateAndPropagate(params: {
  clauseTemplateId: string;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
  changelog: string;
  severity: UpdateSeverity;
  publishedBy: string;
}): Promise<{
  newClauseVersionId: string;
  version: number;
  propagation: PropagationSummary;
}> {
  const template = await db.query.clauseTemplates.findFirst({
    where: eq(clauseTemplates.id, params.clauseTemplateId),
  });
  if (!template) {
    throw new Error("Clause template not found");
  }

  const latestVersion = await db.query.clauseVersions.findFirst({
    where: and(
      eq(clauseVersions.clauseTemplateId, template.id),
      eq(clauseVersions.isLatest, true)
    ),
    orderBy: [desc(clauseVersions.version)],
  });

  const nextClauseVersionNum = (latestVersion?.version ?? 0) + 1;

  if (latestVersion) {
    await db
      .update(clauseVersions)
      .set({ isLatest: false })
      .where(eq(clauseVersions.id, latestVersion.id));
  }

  const newClauseVersionId = crypto.randomUUID();
  await db.insert(clauseVersions).values({
    id: newClauseVersionId,
    clauseTemplateId: template.id,
    version: nextClauseVersionNum,
    titleId: params.titleId,
    titleEn: params.titleEn,
    bodyId: params.bodyId,
    bodyEn: params.bodyEn,
    changelog: params.changelog,
    severity: params.severity,
    isLatest: true,
    publishedBy: params.publishedBy,
  });

  const activeClausesForDoc = await getActiveCompilableClauses(template.docType);
  const allSites = await db.select().from(sites);

  let affectedSites = 0;
  let autoPublished = 0;
  let queuedForReview = 0;

  for (const site of allSites) {
    const qRow = await db.query.questionnaires.findFirst({
      where: eq(questionnaires.siteId, site.id),
    });
    if (!qRow) continue;

    const parsed = questionnaireSchema.safeParse(qRow.answersJson);
    if (!parsed.success) continue;

    if (!evaluateClauseCondition(template.conditionJson, parsed.data)) {
      continue;
    }

    affectedSites++;

    const compiled = compileDocument(
      template.docType,
      parsed.data,
      activeClausesForDoc
    );

    const currentPublished = await db.query.documentSnapshots.findFirst({
      where: and(
        eq(documentSnapshots.siteId, site.id),
        eq(documentSnapshots.docType, template.docType),
        eq(documentSnapshots.status, "published")
      ),
      orderBy: [desc(documentSnapshots.createdAt)],
    });

    const nextVersion = bumpSemver(
      currentPublished?.versionNumber,
      params.severity
    );

    const diffSummary = currentPublished
      ? computeDocumentDiff(
          currentPublished.contentIdMd,
          compiled.contentIdMd,
          currentPublished.contentEnMd,
          compiled.contentEnMd,
          params.changelog
        )
      : null;

    const action = resolvePropagationAction(site.autoPublishUpdates);

    if (action.status === "published" && currentPublished) {
      await db
        .update(documentSnapshots)
        .set({ status: "archived" })
        .where(eq(documentSnapshots.id, currentPublished.id));
    }

    const snapshotId = crypto.randomUUID();
    await db.insert(documentSnapshots).values({
      id: snapshotId,
      siteId: site.id,
      docType: template.docType,
      versionNumber: nextVersion,
      status: action.status,
      regulationVersionHash: compiled.regulationVersionHash,
      contentIdMd: compiled.contentIdMd,
      contentEnMd: compiled.contentEnMd,
      contentIdHtml: compiled.contentIdHtml,
      contentEnHtml: compiled.contentEnHtml,
      diffSummaryJson: diffSummary,
      publishedAt: action.status === "published" ? new Date() : null,
    });

    await db.insert(complianceNotifications).values({
      id: crypto.randomUUID(),
      userId: site.userId,
      siteId: site.id,
      snapshotId,
      title:
        action.status === "published"
          ? `Pembaruan Regulasi Otomatis (${template.docType.toUpperCase()} v${nextVersion})`
          : `Tinjauan Pembaruan Regulasi Diperlukan (${template.docType.toUpperCase()} v${nextVersion})`,
      summary: params.changelog,
      requiresApproval: action.requiresApproval,
    });

    if (action.status === "published") {
      autoPublished++;
      safeRevalidateSiteTag(site.publicKey);
    } else {
      queuedForReview++;
    }
  }

  return {
    newClauseVersionId,
    version: nextClauseVersionNum,
    propagation: {
      affectedSites,
      autoPublished,
      queuedForReview,
    },
  };
}

/**
 * Approves a pending_review snapshot for a site and publishes it live.
 */
export async function approvePendingSnapshot(siteId: string, snapshotId: string) {
  const site = await db.query.sites.findFirst({ where: eq(sites.id, siteId) });
  if (!site) throw new Error("Site not found");

  const pending = await db.query.documentSnapshots.findFirst({
    where: and(
      eq(documentSnapshots.id, snapshotId),
      eq(documentSnapshots.siteId, siteId),
      eq(documentSnapshots.status, "pending_review")
    ),
  });
  if (!pending) throw new Error("Pending snapshot not found");

  await db
    .update(documentSnapshots)
    .set({ status: "archived" })
    .where(
      and(
        eq(documentSnapshots.siteId, siteId),
        eq(documentSnapshots.docType, pending.docType),
        eq(documentSnapshots.status, "published")
      )
    );

  const [published] = await db
    .update(documentSnapshots)
    .set({
      status: "published",
      publishedAt: new Date(),
    })
    .where(eq(documentSnapshots.id, pending.id))
    .returning();

  await db
    .update(complianceNotifications)
    .set({ isRead: true, requiresApproval: false })
    .where(eq(complianceNotifications.snapshotId, pending.id));

  safeRevalidateSiteTag(site.publicKey);
  return published;
}
