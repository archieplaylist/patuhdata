import crypto from "node:crypto";
import { createTwoFilesPatch } from "diff";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import type {
  ClauseCondition,
  DiffChangeSummary,
  DocType,
} from "@/db/schema";
import type { QuestionnaireAnswers } from "./questionnaire-schema";
import { formatDateEn, formatDateId } from "@/lib/utils";

export interface CompilableClause {
  templateId: string;
  key: string;
  docType: DocType;
  sortOrder: number;
  condition: ClauseCondition;
  legalCitation: string;
  versionId: string;
  version: number;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
}

export interface CompiledDocumentResult {
  docType: DocType;
  regulationVersionHash: string;
  matchedClauseKeys: string[];
  contentIdMd: string;
  contentEnMd: string;
  contentIdHtml: string;
  contentEnHtml: string;
}

/**
 * Evaluates whether a clause template applies to the given questionnaire answers.
 */
export function evaluateClauseCondition(
  condition: ClauseCondition,
  answers: QuestionnaireAnswers
): boolean {
  if (condition.always) return true;

  if (condition.jurisdictionsAny && condition.jurisdictionsAny.length > 0) {
    const match = condition.jurisdictionsAny.some((j) =>
      answers.jurisdictions.includes(j)
    );
    if (!match) return false;
  }

  if (condition.dataCategoriesAny && condition.dataCategoriesAny.length > 0) {
    const match = condition.dataCategoriesAny.some((c) =>
      answers.dataCategories.includes(c as QuestionnaireAnswers["dataCategories"][number])
    );
    if (!match) return false;
  }

  if (condition.serviceModelsAny && condition.serviceModelsAny.length > 0) {
    if (!condition.serviceModelsAny.includes(answers.serviceModel)) {
      return false;
    }
  }

  if (typeof condition.crossBorderTransfer === "boolean") {
    if (answers.crossBorderTransfer !== condition.crossBorderTransfer) {
      return false;
    }
  }

  if (typeof condition.targetsMinors === "boolean") {
    if (answers.targetsMinors !== condition.targetsMinors) {
      return false;
    }
  }

  if (typeof condition.hasPaidPlans === "boolean") {
    if (answers.hasPaidPlans !== condition.hasPaidPlans) {
      return false;
    }
  }

  if (condition.cookieCategoriesAny && condition.cookieCategoriesAny.length > 0) {
    const match = condition.cookieCategoriesAny.some((c) =>
      answers.cookieCategories.includes(c as QuestionnaireAnswers["cookieCategories"][number])
    );
    if (!match) return false;
  }

  return true;
}

const DATA_CATEGORY_LABELS: Record<string, { id: string; en: string }> = {
  identity: { id: "Data Identitas (nama lengkap, tanggal lahir, profil akun)", en: "Identity Data (full name, date of birth, account profile)" },
  contact: { id: "Data Kontak (alamat email, nomor telepon, alamat penagihan)", en: "Contact Data (email address, phone number, billing address)" },
  payment: { id: "Data Transaksi & Pembayaran (riwayat tagihan, token pembayaran terenkripsi)", en: "Transaction & Payment Data (billing history, tokenized payment details)" },
  usage_analytics: { id: "Data Teknis & Penggunaan (alamat IP, jenis peramban, log aktivitas)", en: "Technical & Usage Data (IP address, browser type, activity logs)" },
  location: { id: "Data Lokasi (perkiraan lokasi berbasis IP atau GPS atas persetujuan)", en: "Location Data (approximate IP-based or consent-based GPS location)" },
  user_content: { id: "Konten Pengguna (berkas, komentar, atau data yang Anda unggah)", en: "User Content (files, comments, or data you submit)" },
  cookies: { id: "Data Cookie & Pengenal Perangkat (preferensi sesi dan pelacakan)", en: "Cookie & Device Identifier Data (session preferences and tracking identifiers)" },
};

function escapeMarkdownInline(value: string): string {
  return value.replace(/[<>]/g, "").trim();
}

function buildTemplateVariables(
  answers: QuestionnaireAnswers,
  effectiveDate: Date
): Record<string, string> {
  const customList = answers.customProcessors
    ? answers.customProcessors
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const allProcessors = [...answers.processors, ...customList];

  const processorsBulletId =
    allProcessors.length > 0
      ? allProcessors.map((p) => `- ${escapeMarkdownInline(p)}`).join("\n")
      : "- Tidak ada pemroses data pihak ketiga eksternal yang terdaftar saat ini.";
  const processorsBulletEn =
    allProcessors.length > 0
      ? allProcessors.map((p) => `- ${escapeMarkdownInline(p)}`).join("\n")
      : "- No external third-party data processors are currently registered.";

  const dataCategoriesId = answers.dataCategories
    .map((c) => `- ${DATA_CATEGORY_LABELS[c]?.id ?? c}`)
    .join("\n");
  const dataCategoriesEn = answers.dataCategories
    .map((c) => `- ${DATA_CATEGORY_LABELS[c]?.en ?? c}`)
    .join("\n");

  const securityList = answers.securityMeasures
    .map((m) => `- ${escapeMarkdownInline(m)}`)
    .join("\n");

  const dpoEmail = answers.dpoEmail || answers.contactEmail;
  const dsrEmail = answers.dsrChannelEmail || dpoEmail;
  const dpoName = answers.dpoName || `Tim Kepatuhan Data ${answers.companyName}`;

  const entityPrefix =
    answers.entityType === "Perorangan" || answers.entityType === "Foreign_Entity"
      ? ""
      : `${answers.entityType} `;
  const fullEntityName = answers.companyName.startsWith(entityPrefix.trim()) && entityPrefix
    ? answers.companyName
    : `${entityPrefix}${answers.companyName}`;

  return {
    companyName: escapeMarkdownInline(answers.companyName),
    fullEntityName: escapeMarkdownInline(fullEntityName),
    websiteUrl: escapeMarkdownInline(answers.websiteUrl),
    contactEmail: escapeMarkdownInline(answers.contactEmail),
    physicalAddress: escapeMarkdownInline(answers.physicalAddress),
    dpoName: escapeMarkdownInline(dpoName),
    dpoEmail: escapeMarkdownInline(dpoEmail),
    dsrEmail: escapeMarkdownInline(dsrEmail),
    dataCategoriesId,
    dataCategoriesEn,
    processorsBulletId,
    processorsBulletEn,
    transferCountries: escapeMarkdownInline(
      answers.transferCountries || "Singapura, Amerika Serikat"
    ),
    retentionPeriodId: escapeMarkdownInline(answers.retentionPeriodId),
    retentionPeriodEn: escapeMarkdownInline(answers.retentionPeriodEn),
    securityList,
    refundPolicyDays: String(answers.refundPolicyDays),
    governingLaw: escapeMarkdownInline(answers.governingLaw),
    effectiveDateId: formatDateId(effectiveDate),
    effectiveDateEn: formatDateEn(effectiveDate),
  };
}

export function interpolateTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    return vars[key] ?? "";
  });
}

function renderSafeHtml(markdown: string): string {
  const rawHtml = marked.parse(markdown, { async: false }) as string;
  return DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
  });
}

const DOC_HEADERS: Record<DocType, { id: string; en: string }> = {
  privacy: { id: "Kebijakan Privasi", en: "Privacy Policy" },
  terms: { id: "Syarat dan Ketentuan Layanan", en: "Terms of Service" },
  cookies: { id: "Kebijakan Cookie", en: "Cookie Policy" },
};

/**
 * Deterministic compiler: converts questionnaire answers + active clause versions
 * into normalized Markdown, sanitized HTML, and a reproducible SHA-256 version hash.
 */
export function compileDocument(
  docType: DocType,
  answers: QuestionnaireAnswers,
  clauses: CompilableClause[],
  effectiveDate: Date = new Date()
): CompiledDocumentResult {
  const vars = buildTemplateVariables(answers, effectiveDate);

  const matched = clauses
    .filter((c) => c.docType === docType)
    .filter((c) => evaluateClauseCondition(c.condition, answers))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key));

  const headerId = `# ${DOC_HEADERS[docType].id}\n\n**${vars.fullEntityName}** (${vars.websiteUrl})  \n*Terakhir diperbarui: ${vars.effectiveDateId}*\n`;
  const headerEn = `# ${DOC_HEADERS[docType].en}\n\n**${vars.fullEntityName}** (${vars.websiteUrl})  \n*Last updated: ${vars.effectiveDateEn}*\n`;

  const sectionsId = matched.map((clause, idx) => {
    const num = idx + 1;
    const body = interpolateTemplate(clause.bodyId, vars);
    const citation = clause.legalCitation
      ? `\n\n> *Dasar Regulasi: ${clause.legalCitation}*`
      : "";
    return `## ${num}. ${interpolateTemplate(clause.titleId, vars)}\n\n${body}${citation}`;
  });

  const sectionsEn = matched.map((clause, idx) => {
    const num = idx + 1;
    const body = interpolateTemplate(clause.bodyEn, vars);
    const citation = clause.legalCitation
      ? `\n\n> *Legal Reference: ${clause.legalCitation}*`
      : "";
    return `## ${num}. ${interpolateTemplate(clause.titleEn, vars)}\n\n${body}${citation}`;
  });

  const contentIdMd = [headerId, ...sectionsId].join("\n\n---\n\n");
  const contentEnMd = [headerEn, ...sectionsEn].join("\n\n---\n\n");

  const hashPayload = JSON.stringify({
    docType,
    answers,
    clauses: matched.map((m) => ({ key: m.key, version: m.version, versionId: m.versionId })),
  });
  const regulationVersionHash = crypto
    .createHash("sha256")
    .update(hashPayload)
    .digest("hex")
    .slice(0, 16);

  return {
    docType,
    regulationVersionHash,
    matchedClauseKeys: matched.map((m) => m.key),
    contentIdMd,
    contentEnMd,
    contentIdHtml: renderSafeHtml(contentIdMd),
    contentEnHtml: renderSafeHtml(contentEnMd),
  };
}

export function bumpSemver(
  current: string | undefined,
  severity: "minor_regulatory" | "major_regulatory"
): string {
  if (!current) return "1.0.0";
  const parts = current.split(".").map((n) => Number.parseInt(n, 10) || 0);
  const [major = 1, minor = 0, patch = 0] = parts;
  if (severity === "major_regulatory") {
    return `${major + 1}.0.0`;
  }
  return `${major}.${minor + 1}.${patch === 0 ? 0 : 0}`;
}

export function computeDocumentDiff(
  previousIdMd: string,
  nextIdMd: string,
  previousEnMd: string,
  nextEnMd: string,
  changelog: string
): DiffChangeSummary {
  const patchId = createTwoFilesPatch(
    "previous-id.md",
    "updated-id.md",
    previousIdMd,
    nextIdMd,
    "",
    "",
    { context: 2 }
  );
  const patchEn = createTwoFilesPatch(
    "previous-en.md",
    "updated-en.md",
    previousEnMd,
    nextEnMd,
    "",
    "",
    { context: 2 }
  );

  const lines = patchId.split("\n");
  let addedLines = 0;
  let removedLines = 0;
  for (const line of lines) {
    if (line.startsWith("+") && !line.startsWith("+++")) addedLines++;
    if (line.startsWith("-") && !line.startsWith("---")) removedLines++;
  }

  return {
    addedLines,
    removedLines,
    changelog,
    patchId,
    patchEn,
  };
}
