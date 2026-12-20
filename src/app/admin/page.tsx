import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ScanLine } from "lucide-react";
import { AdminTables } from "@/components/admin/AdminTables";
import { KpiCards } from "@/components/admin/KpiCards";
import { dashboardTotals } from "@/components/admin/report";
import { getAdminDashboard } from "@/services/admin.service";

export const metadata: Metadata = {
  title: "Committee dashboard",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-5 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">Committee dashboard</h1>
        <Link
          href="/admin/scan"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-road px-4 text-sm font-extrabold text-on-road hover:bg-road-hover"
        >
          <ScanLine size={20} strokeWidth={1.75} aria-hidden="true" />
          Scan tickets
        </Link>
      </div>

      <Suspense fallback={<div aria-busy="true" aria-label="Loading the dashboard" className="h-96 animate-pulse rounded-xl bg-line" />}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

// Reads the signed-in committee member, so it must render at request time, not during prerendering.
async function Dashboard() {
  const dashboard = await getAdminDashboard();

  return (
    <>
      <KpiCards totals={dashboardTotals(dashboard)} />
      <AdminTables participants={dashboard.participants} orders={dashboard.orders} />
    </>
  );
}
