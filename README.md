# PatuhData — Generator Kebijakan Privasi & Kepatuhan Data (UU PDP / GDPR)

MVP SaaS untuk membuat, meng-host, meng-embed, mengekspor, dan memperbarui otomatis **Privacy Policy (Kebijakan Privasi)**, **Terms of Service (Syarat & Ketentuan)**, serta **Cookie Policy & Consent Banner** yang sesuai **UU No. 27 Tahun 2022 (UU PDP)** dan **EU GDPR**.

## Fitur Utama MVP
- **Kuesioner Kepatuhan 5 Langkah**: Mengumpulkan profil pengendali data, yurisdiksi (UU PDP / GDPR), kategori data, pemroses pihak ketiga, transfer lintas negara, retensi, dan konfigurasi Terms & Cookie.
- **Deterministic Versioned Clause Engine**: Menghasilkan dokumen bilingual (**Bahasa Indonesia + English**) yang terpetakan ke pasal UU PDP & GDPR dengan hash versi deterministik dan diff otomatis.
- **Regulatory Auto-Update Engine + Admin Console (`/admin/clauses`)**: Saat klausul regulasi diperbarui, situs dengan mode *Auto-Publish* langsung terbarui di halaman publik & embed, sementara situs *Manual Review* menerima notifikasi + diff untuk disetujui.
- **Multi-Channel Delivery**:
  - Hosted Public Pages (`/p/[slug]/privacy`, `/terms`, `/cookies`)
  - Live JS Embed (`public/embed.js`) & `<iframe>` auto-resize (`/embed/[publicKey]/[docType]`)
  - Ekspor statis HTML, Markdown (`.md`), dan Print/PDF (Pro)
- **Cookie Consent Banner (`public/consent.js`)**: Shadow DOM terisolasi, toggle kategori (`Necessary`, `Analytics`, `Marketing`), declarative script blocking (`<script type="text/plain" data-consent-category="analytics">`), `window.PatuhConsent` API, dan Consent Audit Log teranonimisasi + CSV export.
- **Auth & Tier Gating**: Better Auth + Free/Pro plan entitlements dengan `MockBillingProvider` siap dihubungkan ke Midtrans/Xendit/Stripe.

## Menjalankan Secara Lokal

1. **Salin konfigurasi environment** (`.env` sudah tersedia untuk dev lokal):
   ```bash
   cp .env.example .env
   ```

2. **Jalankan PostgreSQL via Docker Compose**:
   ```bash
   docker compose up -d
   ```

3. **Install dependensi, push schema Drizzle, dan seed klausul UU PDP / GDPR**:
   ```bash
   npm install
   npm run db:push
   npm run db:seed
   ```

4. **Build embed scripts (`public/embed.js` & `public/consent.js`) dan jalankan dev server**:
   ```bash
   npm run build:scripts
   npm run dev
   ```

5. **Buka aplikasi**:
   - Landing & Dashboard: `http://localhost:3000`
   - Standalone Host Demo (Embed + Script Blocking): `http://localhost:3000/demo-host.html?siteKey=YOUR_PUBLIC_KEY`

## Pengujian
```bash
npm test
npm run build
```
