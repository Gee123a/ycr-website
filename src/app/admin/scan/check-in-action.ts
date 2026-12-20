"use server";

import type { CheckInResult } from "@/lib/contracts";
import { checkInTicket as verifyTicket } from "@/services/registrations.service";

// The service has no "use server" of its own, and a client component can only call a server action.
export async function checkInTicket(ticketCode: string): Promise<CheckInResult> {
  return verifyTicket(ticketCode);
}
