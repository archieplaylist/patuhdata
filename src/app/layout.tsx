import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatuhData — Generator Kebijakan Privasi & Kepatuhan UU PDP / GDPR",
  description:
    "Buat Privacy Policy, Terms of Service, dan Cookie Consent Banner siap embed yang otomatis diperbarui mengikuti perubahan UU PDP & GDPR.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
