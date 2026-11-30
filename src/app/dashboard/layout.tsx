import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { DashboardNav } from "@/components/dashboard-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardNav userEmail={session.user.email} />
      <main className="mx-auto max-w-6xl px-6 py-8">
        {children}
        <div className="mt-12 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <strong>Disclaimer:</strong> PatuhData menyediakan templat dan otomasi kepatuhan
          berbasis UU No. 27 Tahun 2022 (UU PDP) dan GDPR, bukan nasihat hukum formal atau
          pengganti konsultan hukum.
        </div>
      </main>
    </div>
  );
}
