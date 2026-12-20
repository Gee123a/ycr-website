import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { GateScanner } from "@/components/admin/GateScanner";
import { checkInTicket } from "./check-in-action";

export const metadata: Metadata = {
  title: "Gate scanner",
  robots: { index: false, follow: false },
};

export default function ScanPage() {
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4 py-4">
      <div className="flex items-center gap-2">
        <Link
          href="/admin"
          aria-label="Back to the dashboard"
          className="inline-flex size-11 items-center justify-center rounded-xl text-ink-2 hover:bg-surface"
        >
          <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <h1 className="text-xl font-extrabold">Gate scanner</h1>
      </div>


      <GateScanner checkIn={checkInTicket} />
    </main>
  );
}
