import type { ClauseCondition, DocType, RegulationCode } from "@/db/schema";

export interface SeedRegulationPack {
  code: RegulationCode;
  name: string;
  description: string;
  currentVersion: string;
}

export interface SeedClauseDefinition {
  packCode: RegulationCode;
  key: string;
  docType: DocType;
  sortOrder: number;
  condition: ClauseCondition;
  legalCitation: string;
  titleId: string;
  titleEn: string;
  bodyId: string;
  bodyEn: string;
}

export const SEED_REGULATION_PACKS: SeedRegulationPack[] = [
  {
    code: "UU_PDP_ID",
    name: "UU PDP Indonesia (UU No. 27 Tahun 2022)",
    description:
      "Klausul kepatuhan Pelindungan Data Pribadi sesuai Undang-Undang Nomor 27 Tahun 2022 Republik Indonesia.",
    currentVersion: "1.0.0",
  },
  {
    code: "GDPR_EU",
    name: "EU General Data Protection Regulation (GDPR)",
    description:
      "Compliance clauses aligned with Regulation (EU) 2016/679 (GDPR) for EEA/EU data subjects.",
    currentVersion: "1.0.0",
  },
  {
    code: "TOS_GENERAL",
    name: "Terms of Service Standard Pack",
    description:
      "Standard Terms of Service clauses for SaaS, e-commerce, marketplace, and digital platforms.",
    currentVersion: "1.0.0",
  },
  {
    code: "COOKIE_GENERAL",
    name: "Cookie & ePrivacy / UU PDP Consent Pack",
    description:
      "Transparent cookie disclosures and consent preference clauses for web applications.",
    currentVersion: "1.0.0",
  },
];

export const SEED_CLAUSES: SeedClauseDefinition[] = [
  // ================= PRIVACY POLICY =================
  {
    packCode: "UU_PDP_ID",
    key: "privacy.controller_identity",
    docType: "privacy",
    sortOrder: 10,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 1 & Pasal 21; GDPR Art. 13(1)(a)",
    titleId: "Identitas Pengendali Data Pribadi",
    titleEn: "Identity of the Data Controller",
    bodyId: `Kebijakan Privasi ini menjelaskan bagaimana **{{fullEntityName}}** ("Kami") mengumpulkan, menggunakan, menyimpan, dan melindungi Data Pribadi Anda saat mengakses atau menggunakan layanan di {{websiteUrl}}.

- **Nama Pengendali Data**: {{fullEntityName}}
- **Alamat**: {{physicalAddress}}
- **Email Kontak**: {{contactEmail}}
- **Pejabat Pelindung Data Pribadi (DPO)**: {{dpoName}} ({{dpoEmail}})`,
    bodyEn: `This Privacy Policy explains how **{{fullEntityName}}** ("We", "Us") collects, uses, stores, and protects your Personal Data when you access or use our services at {{websiteUrl}}.

- **Data Controller**: {{fullEntityName}}
- **Address**: {{physicalAddress}}
- **Contact Email**: {{contactEmail}}
- **Data Protection Officer (DPO)**: {{dpoName}} ({{dpoEmail}})`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.data_collected",
    docType: "privacy",
    sortOrder: 20,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 4 (Data Pribadi Umum & Spesifik); GDPR Art. 4(1)",
    titleId: "Kategori Data Pribadi yang Dikumpulkan",
    titleEn: "Categories of Personal Data Collected",
    bodyId: `Kami mengumpulkan kategori Data Pribadi berikut secara terbatas, sah, dan transparan sesuai kebutuhan layanan:

{{dataCategoriesId}}`,
    bodyEn: `We collect the following categories of Personal Data in a limited, lawful, and transparent manner as required to provide our services:

{{dataCategoriesEn}}`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.legal_basis_uupdp",
    docType: "privacy",
    sortOrder: 30,
    condition: { jurisdictionsAny: ["UU_PDP_ID"] },
    legalCitation: "UU No. 27 Tahun 2022 (UU PDP) Pasal 20 ayat (2)",
    titleId: "Dasar Pemrosesan Data Pribadi (UU PDP Indonesia)",
    titleEn: "Lawful Basis for Processing (Indonesia UU PDP)",
    bodyId: `Sesuai Pasal 20 ayat (2) UU PDP, setiap pemrosesan Data Pribadi Anda oleh {{fullEntityName}} didasarkan pada salah satu atau lebih dasar yang sah berikut:

1. **Persetujuan yang sah secara eksplisit** dari Anda untuk satu atau beberapa tujuan tertentu yang telah disampaikan.
2. **Pemenuhan kewajiban perjanjian** di mana Anda merupakan salah satu pihak atau untuk memenuhi permintaan Anda sebelum perjanjian.
3. **Pemenuhan kewajiban hukum** dari Pengendali Data Pribadi sesuai ketentuan peraturan perundang-undangan.
4. **Pemenuhan kepentingan yang sah lainnya** dengan memperhatikan tujuan, kebutuhan, dan keseimbangan kepentingan Pengendali Data dan hak Subjek Data.`,
    bodyEn: `Pursuant to Article 20(2) of Indonesia's Personal Data Protection Law (UU No. 27 of 2022), {{fullEntityName}} processes your Personal Data based on one or more of the following lawful bases:

1. **Explicit valid consent** from you for one or more specific purposes communicated to you.
2. **Performance of a contract** to which you are a party or to fulfill your request prior to entering into a contract.
3. **Compliance with legal obligations** applicable to the Data Controller.
4. **Legitimate interests**, taking into account the purpose, necessity, and balance between the Controller's interests and the Data Subject's rights.`,
  },
  {
    packCode: "GDPR_EU",
    key: "privacy.legal_basis_gdpr",
    docType: "privacy",
    sortOrder: 35,
    condition: { jurisdictionsAny: ["GDPR_EU"] },
    legalCitation: "GDPR Article 6(1)(a)-(f)",
    titleId: "Dasar Hukum Pemrosesan bagi Pengguna Uni Eropa/EEA (GDPR)",
    titleEn: "Lawful Basis for Processing under EU GDPR",
    bodyId: `Bagi pengguna yang berada di Wilayah Ekonomi Eropa (EEA) atau Inggris, kami memproses Data Pribadi berdasarkan Pasal 6(1) GDPR, meliputi: (a) Persetujuan eksplisit Anda; (b) Pelaksanaan kontrak layanan; (c) Kepatuhan terhadap kewajiban hukum; dan (f) Kepentingan sah kami yang tidak mengesampingkan hak dan kebebasan fundamental Anda.`,
    bodyEn: `For users located in the European Economic Area (EEA) or the UK, we process Personal Data under Article 6(1) of the GDPR, including: (a) your explicit consent; (b) performance of a contract; (c) compliance with a legal obligation; and (f) our legitimate interests where not overridden by your fundamental rights and freedoms.`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.third_party_processors",
    docType: "privacy",
    sortOrder: 40,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 51; GDPR Art. 28",
    titleId: "Pemroses Data Pihak Ketiga",
    titleEn: "Third-Party Data Processors",
    bodyId: `Kami dapat membagikan Data Pribadi secara terbatas kepada penyedia layanan tepercaya (Pemroses Data) yang terikat kewajiban kerahasiaan dan keamanan data untuk mendukung operasional layanan kami:

{{processorsBulletId}}`,
    bodyEn: `We may share limited Personal Data with trusted service providers (Data Processors) bound by confidentiality and data security agreements to operate our services:

{{processorsBulletEn}}`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.cross_border_transfer",
    docType: "privacy",
    sortOrder: 50,
    condition: { crossBorderTransfer: true },
    legalCitation: "UU PDP Pasal 56; GDPR Chapter V (Art. 44-49)",
    titleId: "Transfer Data Pribadi Lintas Negara",
    titleEn: "International / Cross-Border Data Transfers",
    bodyId: `Data Pribadi Anda dapat ditransfer dan diproses di luar wilayah hukum Indonesia/EEA, termasuk ke: **{{transferCountries}}**.

Kami memastikan bahwa setiap transfer lintas negara memenuhi persyaratan Pasal 56 UU PDP dan Bab V GDPR melalui jaminan pelindungan data yang setara atau lebih tinggi, klausul kontrak standar (Standard Contractual Clauses), atau persetujuan eksplisit Anda.`,
    bodyEn: `Your Personal Data may be transferred to and processed outside your country of residence, including in: **{{transferCountries}}**.

We ensure that any international transfer complies with Article 56 of Indonesia's UU PDP and Chapter V of the GDPR through adequate protection safeguards, Standard Contractual Clauses (SCCs), or your explicit consent.`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.retention_and_security",
    docType: "privacy",
    sortOrder: 60,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 35, 39 & Pasal 46 (Notifikasi 3x24 jam); GDPR Art. 32 & 33 (72 hours)",
    titleId: "Masa Retensi, Keamanan Data & Notifikasi Kegagalan Pelindungan",
    titleEn: "Data Retention, Security & Breach Notification",
    bodyId: `**Masa Retensi:** Kami menyimpan Data Pribadi Anda selama: **{{retentionPeriodId}}**. Setelah masa retensi berakhir, data akan dihapus atau dianonimkan secara aman.

**Langkah Keamanan:**
{{securityList}}

**Notifikasi Pelanggaran Data:** Apabila terjadi kegagalan pelindungan Data Pribadi, kami akan menyampaikan pemberitahuan tertulis paling lambat **3 x 24 jam (72 jam)** kepada Subjek Data Pribadi yang terdampak dan otoritas pengawas yang berwenang sesuai ketentuan UU PDP Pasal 46 dan GDPR Pasal 33.`,
    bodyEn: `**Retention Period:** We retain your Personal Data for: **{{retentionPeriodEn}}**. Once the retention period expires, data is securely deleted or anonymized.

**Security Measures:**
{{securityList}}

**Data Breach Notification:** In the event of a Personal Data breach, we will notify affected Data Subjects and the relevant supervisory authority within **72 hours (3 x 24 hours)** as required under UU PDP Article 46 and GDPR Article 33.`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.data_subject_rights_uupdp",
    docType: "privacy",
    sortOrder: 70,
    condition: { jurisdictionsAny: ["UU_PDP_ID"] },
    legalCitation: "UU PDP Pasal 5 sampai dengan Pasal 15",
    titleId: "Hak Subjek Data Pribadi (UU PDP)",
    titleEn: "Data Subject Rights (Indonesia UU PDP)",
    bodyId: `Berdasarkan Pasal 5–15 UU PDP, Anda berhak untuk:
- Mendapatkan kejelasan identitas, dasar kepentingan hukum, dan tujuan pemrosesan Data Pribadi.
- Melengkapi, memperbarui, dan/atau memperbaiki kesalahan Data Pribadi Anda.
- Mendapatkan akses dan memperoleh salinan Data Pribadi Anda.
- Mengakhiri pemrosesan, menghapus, dan/atau memusnahkan Data Pribadi Anda.
- Menarik kembali persetujuan pemrosesan Data Pribadi yang telah diberikan.
- Mengajukan keberatan atas pengambilan keputusan yang hanya didasarkan pada pemrosesan otomatis.
- Meminta penundaan atau pembatasan pemrosesan secara proporsional.

Untuk menggunakan hak Anda, hubungi kami melalui email **{{dsrEmail}}**. Kami akan menanggapi permintaan Anda dalam waktu maksimal 3 x 24 jam sejak permintaan diterima.`,
    bodyEn: `Under Articles 5–15 of Indonesia's UU PDP, you have the right to:
- Obtain clarity on the identity, lawful basis, and purpose of Personal Data processing.
- Complete, update, and/or rectify errors in your Personal Data.
- Access and obtain a copy of your Personal Data.
- Terminate processing, delete, and/or destroy your Personal Data.
- Withdraw consent previously granted for Personal Data processing.
- Object to decisions based solely on automated processing.
- Request suspension or restriction of processing proportionally.

To exercise your rights, contact us at **{{dsrEmail}}**. We will respond within 72 hours (3 x 24 hours) of receiving a verified request.`,
  },
  {
    packCode: "GDPR_EU",
    key: "privacy.data_subject_rights_gdpr",
    docType: "privacy",
    sortOrder: 75,
    condition: { jurisdictionsAny: ["GDPR_EU"] },
    legalCitation: "GDPR Articles 15–22 & 77",
    titleId: "Hak Tambahan bagi Pengguna Uni Eropa (GDPR)",
    titleEn: "Additional Rights for EU/EEA Residents (GDPR)",
    bodyId: `Pengguna di EEA memiliki hak akses (Pasal 15), perbaikan (Pasal 16), penghapusan/"hak untuk dilupakan" (Pasal 17), pembatasan pemrosesan (Pasal 18), portabilitas data (Pasal 20), hak menolak pemrosesan (Pasal 21), serta hak mengajukan pengaduan ke otoritas pengawas perlindungan data setempat (Pasal 77). Hubungi **{{dsrEmail}}** untuk mengajukan permintaan.`,
    bodyEn: `EEA residents have the right of access (Art. 15), rectification (Art. 16), erasure/"right to be forgotten" (Art. 17), restriction of processing (Art. 18), data portability (Art. 20), right to object (Art. 21), and the right to lodge a complaint with a local supervisory authority (Art. 77). Contact **{{dsrEmail}}** to exercise these rights.`,
  },
  {
    packCode: "UU_PDP_ID",
    key: "privacy.minors_protection",
    docType: "privacy",
    sortOrder: 80,
    condition: { targetsMinors: true },
    legalCitation: "UU PDP Pasal 25; GDPR Art. 8",
    titleId: "Pelindungan Data Pribadi Anak",
    titleEn: "Protection of Children's Personal Data",
    bodyId: `Layanan kami dapat diakses oleh pengguna di bawah umur. Sesuai Pasal 25 UU PDP dan Pasal 8 GDPR, pemrosesan Data Pribadi anak wajib mendapatkan persetujuan yang dapat diverifikasi dari orang tua atau wali yang sah.`,
    bodyEn: `Our service may be accessed by minors. In accordance with UU PDP Article 25 and GDPR Article 8, processing of children's Personal Data requires verifiable consent from a parent or legal guardian.`,
  },

  // ================= TERMS OF SERVICE =================
  {
    packCode: "TOS_GENERAL",
    key: "terms.acceptance",
    docType: "terms",
    sortOrder: 10,
    condition: { always: true },
    legalCitation: "KUHPerdata Pasal 1320; UU ITE",
    titleId: "Penerimaan Syarat dan Ketentuan",
    titleEn: "Acceptance of Terms",
    bodyId: `Dengan mengakses atau menggunakan layanan **{{fullEntityName}}** di {{websiteUrl}}, Anda menyetujui untuk terikat oleh Syarat dan Ketentuan ini. Apabila Anda tidak menyetujui bagian mana pun dari syarat ini, mohon untuk tidak menggunakan layanan kami.`,
    bodyEn: `By accessing or using **{{fullEntityName}}** at {{websiteUrl}}, you agree to be bound by these Terms of Service. If you do not agree to any part of these terms, please discontinue use of our services.`,
  },
  {
    packCode: "TOS_GENERAL",
    key: "terms.account_and_conduct",
    docType: "terms",
    sortOrder: 20,
    condition: { always: true },
    legalCitation: "UU ITE & Standar Penggunaan Wajar",
    titleId: "Akun Pengguna & Penggunaan yang Dilarang",
    titleEn: "User Accounts & Acceptable Use",
    bodyId: `Anda bertanggung jawab menjaga kerahasiaan kredensial akun Anda serta seluruh aktivitas yang terjadi di dalamnya. Anda dilarang menggunakan layanan untuk aktivitas ilegal, pelanggaran hak kekayaan intelektual, distribusi malware, atau upaya akses tanpa izin ke sistem kami.`,
    bodyEn: `You are responsible for safeguarding your account credentials and all activities under your account. You must not use the service for unlawful activities, intellectual property infringement, malware distribution, or unauthorized access attempts.`,
  },
  {
    packCode: "TOS_GENERAL",
    key: "terms.billing_and_refunds",
    docType: "terms",
    sortOrder: 30,
    condition: { hasPaidPlans: true },
    legalCitation: "UU Perlindungan Konsumen No. 8 Tahun 1999",
    titleId: "Pembayaran, Langganan & Kebijakan Pengembalian Dana",
    titleEn: "Billing, Subscriptions & Refund Policy",
    bodyId: `Layanan berbayar ditagih di muka sesuai paket yang Anda pilih. Anda dapat mengajukan permintaan pengembalian dana (refund) dalam waktu **{{refundPolicyDays}} hari** sejak tanggal transaksi apabila memenuhi ketentuan kelayakan kami, dengan menghubungi **{{contactEmail}}**.`,
    bodyEn: `Paid services are billed in advance according to your selected plan. You may request a refund within **{{refundPolicyDays}} days** of the transaction date subject to eligibility by contacting **{{contactEmail}}**.`,
  },
  {
    packCode: "TOS_GENERAL",
    key: "terms.liability_and_governing_law",
    docType: "terms",
    sortOrder: 40,
    condition: { always: true },
    legalCitation: "Hukum yang Berlaku ({{governingLaw}})",
    titleId: "Batasan Tanggung Jawab & Hukum yang Berlaku",
    titleEn: "Limitation of Liability & Governing Law",
    bodyId: `Layanan disediakan "sebagaimana adanya" (*as is*). Sejauh diizinkan oleh hukum yang berlaku, {{fullEntityName}} tidak bertanggung jawab atas kerugian tidak langsung atau insidental. Syarat dan Ketentuan ini diatur dan ditafsirkan berdasarkan hukum **{{governingLaw}}**.`,
    bodyEn: `The service is provided on an "as is" basis. To the fullest extent permitted by applicable law, {{fullEntityName}} shall not be liable for indirect or incidental damages. These Terms shall be governed by and construed in accordance with the laws of **{{governingLaw}}**.`,
  },

  // ================= COOKIE POLICY =================
  {
    packCode: "COOKIE_GENERAL",
    key: "cookies.overview",
    docType: "cookies",
    sortOrder: 10,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 20; ePrivacy Directive / GDPR Art. 7",
    titleId: "Apa Itu Cookie & Bagaimana Kami Menggunakannya",
    titleEn: "What Are Cookies & How We Use Them",
    bodyId: `**{{fullEntityName}}** menggunakan cookie dan teknologi penyimpanan lokal serupa di {{websiteUrl}} untuk memastikan situs berfungsi dengan aman, mengingat preferensi Anda, dan memahami kinerja layanan. Cookie non-esensial hanya akan diaktifkan setelah Anda memberikan persetujuan eksplisit melalui banner preferensi cookie kami.`,
    bodyEn: `**{{fullEntityName}}** uses cookies and similar local storage technologies on {{websiteUrl}} to ensure secure functionality, remember your preferences, and understand service performance. Non-essential cookies are only activated after you grant explicit consent via our cookie consent banner.`,
  },
  {
    packCode: "COOKIE_GENERAL",
    key: "cookies.necessary",
    docType: "cookies",
    sortOrder: 20,
    condition: { always: true },
    legalCitation: "Strictly Necessary Exception",
    titleId: "Cookie Esensial (Strictly Necessary)",
    titleEn: "Strictly Necessary Cookies",
    bodyId: `Cookie ini wajib aktif agar fungsi dasar situs web seperti autentikasi sesi, keamanan CSRF, dan penyimpanan pilihan persetujuan cookie Anda dapat berjalan dengan semestinya. Cookie ini tidak dapat dinonaktifkan.`,
    bodyEn: `These cookies are essential for core website functionality such as session authentication, CSRF protection, and storing your cookie consent choices. They cannot be disabled.`,
  },
  {
    packCode: "COOKIE_GENERAL",
    key: "cookies.analytics",
    docType: "cookies",
    sortOrder: 30,
    condition: { cookieCategoriesAny: ["analytics"] },
    legalCitation: "UU PDP Pasal 20; GDPR Art. 6(1)(a)",
    titleId: "Cookie Analitik & Kinerja",
    titleEn: "Analytics & Performance Cookies",
    bodyId: `Cookie analitik membantu kami memahami bagaimana pengunjung berinteraksi dengan situs web (misalnya halaman populer dan metrik kinerja) secara agregat. Skrip analitik diblokir secara otomatis sampai Anda mengaktifkan kategori **Analitik** pada pengaturan cookie.`,
    bodyEn: `Analytics cookies help us understand how visitors interact with our website (such as popular pages and performance metrics) in aggregate. Analytics scripts are blocked automatically until you enable the **Analytics** category in cookie preferences.`,
  },
  {
    packCode: "COOKIE_GENERAL",
    key: "cookies.marketing",
    docType: "cookies",
    sortOrder: 40,
    condition: { cookieCategoriesAny: ["marketing"] },
    legalCitation: "UU PDP Pasal 20; GDPR Art. 6(1)(a)",
    titleId: "Cookie Pemasaran & Personalisasi",
    titleEn: "Marketing & Personalization Cookies",
    bodyId: `Cookie pemasaran digunakan untuk mengukur efektivitas kampanye dan menampilkan konten atau iklan yang lebih relevan. Kategori ini nonaktif secara bawaan dan hanya berjalan atas persetujuan eksplisit Anda.`,
    bodyEn: `Marketing cookies are used to measure campaign effectiveness and deliver more relevant content or advertisements. This category is disabled by default and only runs with your explicit consent.`,
  },
  {
    packCode: "COOKIE_GENERAL",
    key: "cookies.manage_preferences",
    docType: "cookies",
    sortOrder: 50,
    condition: { always: true },
    legalCitation: "UU PDP Pasal 9 (Hak Menarik Persetujuan); GDPR Art. 7(3)",
    titleId: "Mengubah atau Menarik Persetujuan Cookie",
    titleEn: "Managing or Withdrawing Cookie Consent",
    bodyId: `Anda dapat mengubah atau menarik persetujuan cookie kapan saja melalui tombol **Pengaturan Cookie** di pojok bawah situs kami, atau melalui pengaturan peramban Anda. Untuk pertanyaan lebih lanjut, hubungi **{{contactEmail}}**.`,
    bodyEn: `You may change or withdraw your cookie consent at any time using the **Cookie Settings** button at the bottom of our website, or through your browser settings. For further inquiries, contact **{{contactEmail}}**.`,
  },
];
