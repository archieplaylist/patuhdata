import { z } from "zod";

export const JURISDICTIONS = ["UU_PDP_ID", "GDPR_EU"] as const;
export type Jurisdiction = (typeof JURISDICTIONS)[number];

export const ENTITY_TYPES = [
  "PT",
  "CV",
  "Perorangan",
  "Yayasan",
  "Foreign_Entity",
] as const;

export const DATA_CATEGORIES = [
  "identity",
  "contact",
  "payment",
  "usage_analytics",
  "location",
  "user_content",
  "cookies",
] as const;

export const SERVICE_MODELS = [
  "saas",
  "ecommerce",
  "content_blog",
  "marketplace",
  "mobile_app",
] as const;

export const PRESET_PROCESSORS = [
  "Google Analytics",
  "Meta Pixel",
  "Midtrans",
  "Xendit",
  "Stripe",
  "Amazon Web Services (AWS)",
  "Vercel",
  "Firebase",
  "PostHog",
  "Cloudflare",
] as const;

export const COOKIE_CATEGORIES = ["necessary", "analytics", "marketing"] as const;

export const questionnaireSchema = z.object({
  // Step 1: Business & Identity
  companyName: z.string().min(2, "Nama bisnis minimal 2 karakter").max(120),
  entityType: z.enum(ENTITY_TYPES).default("PT"),
  websiteUrl: z.string().url("Masukkan URL valid (https://...)"),
  contactEmail: z.string().email("Email kontak tidak valid"),
  physicalAddress: z.string().min(5, "Alamat minimal 5 karakter").max(300),
  dpoName: z.string().max(120).optional().default(""),
  dpoEmail: z.string().email().optional().or(z.literal("")).default(""),

  // Step 2: Jurisdictions & Audience
  jurisdictions: z
    .array(z.enum(JURISDICTIONS))
    .min(1, "Pilih minimal satu regulasi (UU PDP / GDPR)"),
  targetsMinors: z.boolean().default(false),

  // Step 3: Data Collection & Processors
  dataCategories: z
    .array(z.enum(DATA_CATEGORIES))
    .min(1, "Pilih minimal satu kategori data"),
  processors: z.array(z.string().max(100)).default([]),
  customProcessors: z.string().max(400).optional().default(""),
  crossBorderTransfer: z.boolean().default(false),
  transferCountries: z.string().max(200).optional().default("Singapura, Amerika Serikat"),

  // Step 4: Retention, Security & Rights
  retentionPeriodId: z.string().min(3).max(200).default("5 tahun sejak penutupan akun atau sesuai kewajiban hukum"),
  retentionPeriodEn: z.string().min(3).max(200).default("5 years after account closure or as required by applicable law"),
  securityMeasures: z.array(z.string()).default(["SSL/TLS Encryption", "Role-Based Access Control", "Regular Security Audits"]),
  dsrChannelEmail: z.string().email().optional().or(z.literal("")).default(""),

  // Step 5: Terms of Service & Cookies
  serviceModel: z.enum(SERVICE_MODELS).default("saas"),
  hasPaidPlans: z.boolean().default(true),
  refundPolicyDays: z.number().int().min(0).max(365).default(14),
  governingLaw: z.string().min(2).max(120).default("Republik Indonesia"),
  cookieCategories: z
    .array(z.enum(COOKIE_CATEGORIES))
    .default(["necessary", "analytics"]),
});

export type QuestionnaireAnswers = z.infer<typeof questionnaireSchema>;

export const DEFAULT_QUESTIONNAIRE_ANSWERS: QuestionnaireAnswers = {
  companyName: "",
  entityType: "PT",
  websiteUrl: "https://example.com",
  contactEmail: "privacy@example.com",
  physicalAddress: "Jakarta, Indonesia",
  dpoName: "",
  dpoEmail: "",
  jurisdictions: ["UU_PDP_ID", "GDPR_EU"],
  targetsMinors: false,
  dataCategories: ["identity", "contact", "usage_analytics", "cookies"],
  processors: ["Google Analytics", "Vercel"],
  customProcessors: "",
  crossBorderTransfer: true,
  transferCountries: "Singapura, Amerika Serikat, Uni Eropa",
  retentionPeriodId: "5 tahun sejak penutupan akun atau sesuai ketentuan peraturan perundang-undangan",
  retentionPeriodEn: "5 years following account closure or as required by applicable statutory obligations",
  securityMeasures: [
    "Enkripsi transit (TLS/HTTPS) dan saat disimpan (AES-256)",
    "Kontrol akses berbasis peran (RBAC)",
    "Pemantauan keamanan dan pencadangan berkala",
  ],
  dsrChannelEmail: "",
  serviceModel: "saas",
  hasPaidPlans: true,
  refundPolicyDays: 14,
  governingLaw: "Republik Indonesia",
  cookieCategories: ["necessary", "analytics", "marketing"],
};
