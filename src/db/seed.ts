import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  clauseTemplates,
  clauseVersions,
  regulationPacks,
} from "./schema";
import {
  SEED_CLAUSES,
  SEED_REGULATION_PACKS,
} from "@/lib/compliance/default-clauses";

export async function seedRegulationClauses() {
  console.log("Seeding regulation packs and versioned clauses...");

  const packIdByCode = new Map<string, string>();

  for (const pack of SEED_REGULATION_PACKS) {
    const existing = await db.query.regulationPacks.findFirst({
      where: eq(regulationPacks.code, pack.code),
    });

    if (existing) {
      packIdByCode.set(pack.code, existing.id);
    } else {
      const id = crypto.randomUUID();
      await db.insert(regulationPacks).values({
        id,
        code: pack.code,
        name: pack.name,
        description: pack.description,
        currentVersion: pack.currentVersion,
      });
      packIdByCode.set(pack.code, id);
    }
  }

  let insertedCount = 0;
  for (const clause of SEED_CLAUSES) {
    const packId = packIdByCode.get(clause.packCode);
    if (!packId) continue;

    const existing = await db.query.clauseTemplates.findFirst({
      where: eq(clauseTemplates.key, clause.key),
    });

    if (existing) continue;

    const templateId = crypto.randomUUID();
    await db.insert(clauseTemplates).values({
      id: templateId,
      packId,
      key: clause.key,
      docType: clause.docType,
      sortOrder: clause.sortOrder,
      conditionJson: clause.condition,
      legalCitation: clause.legalCitation,
      isActive: true,
    });

    await db.insert(clauseVersions).values({
      id: crypto.randomUUID(),
      clauseTemplateId: templateId,
      version: 1,
      titleId: clause.titleId,
      titleEn: clause.titleEn,
      bodyId: clause.bodyId,
      bodyEn: clause.bodyEn,
      changelog: "Initial UU PDP / GDPR baseline clause",
      severity: "minor_regulatory",
      isLatest: true,
      publishedBy: "system-seed",
    });

    insertedCount++;
  }

  console.log(`Seed complete. Inserted ${insertedCount} new clause templates.`);
}

if (require.main === module) {
  seedRegulationClauses()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
