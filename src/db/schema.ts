import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// ============================================================
// 1. Better Auth Core Tables
// ============================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("user"), // "user" | "admin"
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ============================================================
// 2. Subscriptions & Billing (Free / Pro Gating)
// ============================================================

export type PlanTier = "free" | "pro";

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    plan: text("plan").$type<PlanTier>().notNull().default("free"),
    status: text("status").notNull().default("active"), // "active" | "canceled" | "past_due"
    provider: text("provider").notNull().default("mock"), // "mock" | "midtrans" | "xendit" | "stripe"
    externalId: text("external_id"),
    currentPeriodEnd: timestamp("current_period_end"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("subscriptions_user_id_idx").on(table.userId)]
);

// ============================================================
// 3. Sites & Questionnaires
// ============================================================

export interface ConsentBannerConfig {
  enabled: boolean;
  position: "bottom-bar" | "bottom-left" | "bottom-right";
  theme: "light" | "dark";
  accentColor: string;
  showPoweredBy: boolean;
  defaultLocale: "id" | "en";
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
}

export const DEFAULT_CONSENT_CONFIG: ConsentBannerConfig = {
  enabled: true,
  position: "bottom-bar",
  theme: "light",
  accentColor: "#0f172a",
  showPoweredBy: true,
  defaultLocale: "id",
  titleId: "Kami menghargai privasi Anda",
  titleEn: "We value your privacy",
  descriptionId:
    "Kami menggunakan cookie untuk meningkatkan pengalaman Anda, menganalisis lalu lintas, dan menampilkan konten yang relevan sesuai UU PDP & GDPR.",
  descriptionEn:
    "We use cookies to enhance your browsing experience, analyze traffic, and serve relevant content in compliance with UU PDP & GDPR.",
};

export const sites = pgTable(
  "sites",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    publicKey: text("public_key").notNull().unique(),
    domain: text("domain").notNull(),
    autoPublishUpdates: boolean("auto_publish_updates").notNull().default(true),
    defaultLocale: text("default_locale").$type<"id" | "en">().notNull().default("id"),
    consentConfigJson: jsonb("consent_config_json")
      .$type<ConsentBannerConfig>()
      .notNull()
      .default(DEFAULT_CONSENT_CONFIG),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("sites_user_id_idx").on(table.userId)]
);

export const questionnaires = pgTable(
  "questionnaires",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    answersJson: jsonb("answers_json").$type<Record<string, unknown>>().notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("questionnaires_site_id_idx").on(table.siteId)]
);

// ============================================================
// 4. Deterministic Regulation & Clause Engine
// ============================================================

export type RegulationCode = "UU_PDP_ID" | "GDPR_EU" | "TOS_GENERAL" | "COOKIE_GENERAL";
export type DocType = "privacy" | "terms" | "cookies";
export type UpdateSeverity = "minor_regulatory" | "major_regulatory";

export interface ClauseCondition {
  always?: boolean;
  jurisdictionsAny?: ("UU_PDP_ID" | "GDPR_EU")[];
  dataCategoriesAny?: string[];
  serviceModelsAny?: string[];
  crossBorderTransfer?: boolean;
  targetsMinors?: boolean;
  hasPaidPlans?: boolean;
  cookieCategoriesAny?: string[];
}

export const regulationPacks = pgTable("regulation_packs", {
  id: text("id").primaryKey(),
  code: text("code").$type<RegulationCode>().notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  currentVersion: text("current_version").notNull().default("1.0.0"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const clauseTemplates = pgTable(
  "clause_templates",
  {
    id: text("id").primaryKey(),
    packId: text("pack_id")
      .notNull()
      .references(() => regulationPacks.id, { onDelete: "cascade" }),
    key: text("key").notNull().unique(),
    docType: text("doc_type").$type<DocType>().notNull(),
    sortOrder: integer("sort_order").notNull().default(100),
    conditionJson: jsonb("condition_json").$type<ClauseCondition>().notNull(),
    legalCitation: text("legal_citation").notNull().default(""),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("clause_templates_doc_type_idx").on(table.docType)]
);

export const clauseVersions = pgTable(
  "clause_versions",
  {
    id: text("id").primaryKey(),
    clauseTemplateId: text("clause_template_id")
      .notNull()
      .references(() => clauseTemplates.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    titleId: text("title_id").notNull(),
    titleEn: text("title_en").notNull(),
    bodyId: text("body_id").notNull(),
    bodyEn: text("body_en").notNull(),
    changelog: text("changelog").notNull().default("Initial version"),
    severity: text("severity").$type<UpdateSeverity>().notNull().default("minor_regulatory"),
    isLatest: boolean("is_latest").notNull().default(true),
    publishedBy: text("published_by"),
    publishedAt: timestamp("published_at").notNull().defaultNow(),
  },
  (table) => [
    index("clause_versions_template_latest_idx").on(table.clauseTemplateId, table.isLatest),
  ]
);

// ============================================================
// 5. Compiled Document Snapshots & Compliance Notifications
// ============================================================

export type SnapshotStatus = "published" | "pending_review" | "archived";

export interface DiffChangeSummary {
  addedLines: number;
  removedLines: number;
  changelog: string;
  patchId: string;
  patchEn: string;
}

export const documentSnapshots = pgTable(
  "document_snapshots",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    docType: text("doc_type").$type<DocType>().notNull(),
    versionNumber: text("version_number").notNull(), // e.g., "1.0.0", "1.1.0"
    status: text("status").$type<SnapshotStatus>().notNull().default("published"),
    regulationVersionHash: text("regulation_version_hash").notNull(),
    contentIdMd: text("content_id_md").notNull(),
    contentEnMd: text("content_en_md").notNull(),
    contentIdHtml: text("content_id_html").notNull(),
    contentEnHtml: text("content_en_html").notNull(),
    diffSummaryJson: jsonb("diff_summary_json").$type<DiffChangeSummary | null>(),
    publishedAt: timestamp("published_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("document_snapshots_site_doc_status_idx").on(
      table.siteId,
      table.docType,
      table.status
    ),
  ]
);

export const complianceNotifications = pgTable(
  "compliance_notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    snapshotId: text("snapshot_id").references(() => documentSnapshots.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    requiresApproval: boolean("requires_approval").notNull().default(false),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("compliance_notifications_user_idx").on(table.userId)]
);

// ============================================================
// 6. Cookie Consent Audit Logs (UU PDP Art. 20 / GDPR Art. 7)
// ============================================================

export interface ConsentCategoriesChoice {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
}

export const consentLogs = pgTable(
  "consent_logs",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    visitorHash: text("visitor_hash").notNull(),
    policyVersion: text("policy_version").notNull(),
    locale: text("locale").$type<"id" | "en">().notNull().default("id"),
    categoriesJson: jsonb("categories_json").$type<ConsentCategoriesChoice>().notNull(),
    userAgentShort: text("user_agent_short"),
    countryCode: text("country_code"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("consent_logs_site_created_idx").on(table.siteId, table.createdAt)]
);
