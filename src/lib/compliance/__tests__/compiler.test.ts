import { describe, it, expect } from "vitest";
import {
  bumpSemver,
  compileDocument,
  computeDocumentDiff,
  evaluateClauseCondition,
  type CompilableClause,
} from "../compiler";
import { SEED_CLAUSES } from "../default-clauses";
import {
  DEFAULT_QUESTIONNAIRE_ANSWERS,
  type QuestionnaireAnswers,
} from "../questionnaire-schema";

const TEST_CLAUSES: CompilableClause[] = SEED_CLAUSES.map((c, idx) => ({
  templateId: `tpl-${idx}`,
  key: c.key,
  docType: c.docType,
  sortOrder: c.sortOrder,
  condition: c.condition,
  legalCitation: c.legalCitation,
  versionId: `ver-${idx}-1`,
  version: 1,
  titleId: c.titleId,
  titleEn: c.titleEn,
  bodyId: c.bodyId,
  bodyEn: c.bodyEn,
}));

const BASE_ANSWERS: QuestionnaireAnswers = {
  ...DEFAULT_QUESTIONNAIRE_ANSWERS,
  companyName: "Nusantara Cloud",
  entityType: "PT",
  websiteUrl: "https://nusantaracloud.id",
  contactEmail: "privacy@nusantaracloud.id",
  physicalAddress: "Jl. Sudirman No. 1, Jakarta",
  dpoName: "Rina Wijaya",
  dpoEmail: "dpo@nusantaracloud.id",
};

describe("Deterministic Clause Compiler (UU PDP / GDPR)", () => {
  it("compiles UU PDP-only privacy policy without GDPR-only clauses", () => {
    const answers: QuestionnaireAnswers = {
      ...BASE_ANSWERS,
      jurisdictions: ["UU_PDP_ID"],
      crossBorderTransfer: false,
      targetsMinors: false,
    };

    const result = compileDocument(
      "privacy",
      answers,
      TEST_CLAUSES,
      new Date("2026-01-15T00:00:00Z")
    );

    expect(result.matchedClauseKeys).toContain("privacy.legal_basis_uupdp");
    expect(result.matchedClauseKeys).toContain("privacy.data_subject_rights_uupdp");
    expect(result.matchedClauseKeys).not.toContain("privacy.legal_basis_gdpr");
    expect(result.matchedClauseKeys).not.toContain("privacy.cross_border_transfer");
    expect(result.matchedClauseKeys).not.toContain("privacy.minors_protection");
    expect(result.contentIdMd).toContain("PT Nusantara Cloud");
    expect(result.contentEnMd).toContain("PT Nusantara Cloud");
    expect(result.contentIdMd).toContain("dpo@nusantaracloud.id");
  });

  it("compiles dual-jurisdiction (UU PDP + GDPR) with cross-border and minors clauses", () => {
    const answers: QuestionnaireAnswers = {
      ...BASE_ANSWERS,
      jurisdictions: ["UU_PDP_ID", "GDPR_EU"],
      crossBorderTransfer: true,
      targetsMinors: true,
    };

    const result = compileDocument(
      "privacy",
      answers,
      TEST_CLAUSES,
      new Date("2026-01-15T00:00:00Z")
    );

    expect(result.matchedClauseKeys).toContain("privacy.legal_basis_uupdp");
    expect(result.matchedClauseKeys).toContain("privacy.legal_basis_gdpr");
    expect(result.matchedClauseKeys).toContain("privacy.cross_border_transfer");
    expect(result.matchedClauseKeys).toContain("privacy.minors_protection");
  });

  it("sanitizes malicious HTML/script payloads in questionnaire answers", () => {
    const answers: QuestionnaireAnswers = {
      ...BASE_ANSWERS,
      companyName: 'Acme <script>alert("xss")</script> Corp',
    };

    const result = compileDocument("privacy", answers, TEST_CLAUSES);
    expect(result.contentIdHtml).not.toContain("<script>");
    expect(result.contentEnHtml).not.toContain("<script>");
  });

  it("produces deterministic hashes and accurate diffs when a clause changes", () => {
    const date = new Date("2026-01-15T00:00:00Z");
    const first = compileDocument("privacy", BASE_ANSWERS, TEST_CLAUSES, date);
    const repeat = compileDocument("privacy", BASE_ANSWERS, TEST_CLAUSES, date);
    expect(first.regulationVersionHash).toBe(repeat.regulationVersionHash);

    const updatedClauses = TEST_CLAUSES.map((c) =>
      c.key === "privacy.retention_and_security"
        ? {
            ...c,
            version: 2,
            versionId: "ver-updated-2",
            bodyId: c.bodyId + "\n\nPembaruan PP Pelaksana UU PDP 2026 berlaku efektif.",
            bodyEn: c.bodyEn + "\n\n2026 UU PDP Implementing Regulation update applies.",
          }
        : c
    );

    const second = compileDocument("privacy", BASE_ANSWERS, updatedClauses, date);
    expect(second.regulationVersionHash).not.toBe(first.regulationVersionHash);

    const diff = computeDocumentDiff(
      first.contentIdMd,
      second.contentIdMd,
      first.contentEnMd,
      second.contentEnMd,
      "Pembaruan PP Pelaksana UU PDP 2026"
    );
    expect(diff.addedLines).toBeGreaterThan(0);
    expect(diff.patchId).toContain("Pembaruan PP Pelaksana UU PDP 2026");
  });

  it("evaluates cookie policy conditions and semver bumping", () => {
    expect(
      evaluateClauseCondition(
        { cookieCategoriesAny: ["marketing"] },
        { ...BASE_ANSWERS, cookieCategories: ["necessary", "analytics"] }
      )
    ).toBe(false);

    expect(
      evaluateClauseCondition(
        { cookieCategoriesAny: ["marketing"] },
        { ...BASE_ANSWERS, cookieCategories: ["necessary", "marketing"] }
      )
    ).toBe(true);

    expect(bumpSemver(undefined, "minor_regulatory")).toBe("1.0.0");
    expect(bumpSemver("1.0.0", "minor_regulatory")).toBe("1.1.0");
    expect(bumpSemver("1.2.0", "major_regulatory")).toBe("2.0.0");
  });
});
