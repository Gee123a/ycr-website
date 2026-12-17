import { z } from "zod";
import { EventSlugSchema, type CheckInResult } from "@/lib/contracts";
import { createClient } from "@/lib/supabase/server";

const CheckInRpcSchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("NOT_FOUND") }),
  z.object({
    status: z.enum(["CHECKED_IN", "ALREADY_CHECKED_IN"]),
    fullName: z.string(),
    eventSlug: EventSlugSchema,
    tierName: z.string(),
    checkedInAt: z.string(),
  }),
]);

// Gate scan for Dave's /admin/scan. The RPC itself rejects non-committee callers, so a forged
// server-action call from a normal user fails here even if the proxy is bypassed.
export async function checkInTicket(ticketCode: string): Promise<CheckInResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("verify_and_checkin_ticket", { p_ticket_code: ticketCode });
  if (error) throw new Error(`check-in failed: ${error.message}`);
  return CheckInRpcSchema.parse(data);
}
