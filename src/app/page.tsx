import Link from "next/link";
import {
  ShieldCheck,
  RefreshCw,
  Code2,
  Cookie,
  Globe,
  FileDown,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            <span className="text-lg tracking-tight">PatuhData</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/demo-host.html" className="text-slate-600 hover:text-slate-900">
              Live Demo Embed
            </Link>
            <Link href="/login" className="text-slate-600 hover:text-slate-900">
              Masuk
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
            >
              Mulai Gratis
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Siap UU No. 27 Tahun 2022 (UU PDP) &amp; EU GDPR
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Kebijakan Privasi, Terms &amp; Cookie Consent yang{" "}
          <span className="text-emerald-600">Otomatis Patuh Regulasi</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Jawab kuesioner 5 menit untuk menghasilkan halaman legal bilingual (ID/EN) siap
          embed, dilengkapi Cookie Consent Banner dengan script blocking dan pembaruan
          otomatis setiap ada perubahan regulasi.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            Buat Dokumen Legal Gratis
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Buka Dashboard
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="border-t border-slate-100 bg-slate-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 md:grid-cols-3">
          {[
            {
              icon: RefreshCw,
              title: "Auto-Update Regulasi",
              desc: "Berbasis mesin klausul terversi (UU PDP & GDPR). Saat regulasi diperbarui, halaman embed Anda ikut terbarui otomatis atau masuk antrean review.",
            },
            {
              icon: Cookie,
              title: "Cookie Banner + Script Blocking",
              desc: "Satu baris <script> ringan (<10KB) dengan Shadow DOM, toggle kategori (Necessary/Analytics/Marketing), dan Consent Audit Log.",
            },
            {
              icon: Globe,
              title: "Bilingual ID & EN Sekali Isi",
              desc: "Satu kuesioner menghasilkan dokumen Kebijakan Privasi, Syarat & Ketentuan, dan Kebijakan Cookie dalam Bahasa Indonesia & Inggris.",
            },
            {
              icon: Code2,
              title: "Hosted Link, JS Embed & iframe",
              desc: "Pilih hosted URL publik siap pakai, embed langsung di halaman Anda dengan auto-sync, atau iframe auto-resize.",
            },
            {
              icon: FileDown,
              title: "Ekspor HTML, Markdown & PDF",
              desc: "Unduh versi statis kapan saja untuk kebutuhan audit internal, app store submission, atau hosting mandiri.",
            },
            {
              icon: ShieldCheck,
              title: "Bukti Persetujuan (Audit Log)",
              desc: "Mencatat persetujuan cookie teranonimisasi lengkap dengan versi kebijakan untuk kepatuhan UU PDP Pasal 20 & GDPR Pasal 7.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <f.icon className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        PatuhData MVP &mdash; Platform otomasi kepatuhan UU PDP &amp; GDPR. Bukan pengganti nasihat hukum formal.
      </footer>
    </div>
  );
}
