import type { AdminDashboardResponse, AdminOrder, AdminParticipant } from "@/lib/contracts";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Orders are service-role only (Keane's RLS), so the dashboard reads with the service-role client
// and must therefore confirm the caller is a committee member itself.
async function requireCommittee() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.app_metadata?.role !== "committee") throw new Error("NOT_AUTHORIZED");
}

type One<T> = T | T[] | null; // PostgREST returns an object or an array depending on the relation

const one = <T>(v: One<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

// shortcut: no pagination, PostgREST caps each query at 1000 rows; add paging if a table outgrows that.
export async function getAdminDashboard(): Promise<AdminDashboardResponse> {
  await requireCommittee();
  const db = createAdminClient();

  const [regs, orders] = await Promise.all([
    db
      .from("registrations")
      .select(
        "id, full_name, nim_or_institution, email, whatsapp, ticket_code, checked_in_at, created_at, events(slug), ticket_tiers(name), orders(payment_status)",
      )
      .order("created_at", { ascending: false }),
    db
      .from("orders")
      .select(
        "order_code, order_type, buyer_name, amount_total_idr, payment_status, payment_method, created_at, order_items(quantity, product_id), donations(campaign)",
      )
      .order("created_at", { ascending: false }),
  ]);
  if (regs.error) throw new Error(`registrations query failed: ${regs.error.message}`);
  if (orders.error) throw new Error(`orders query failed: ${orders.error.message}`);

  const participants = (regs.data ?? []).map((r): AdminParticipant => ({
    registrationId: r.id,
    fullName: r.full_name,
    nimOrInstitution: r.nim_or_institution ?? "",
    email: r.email,
    whatsapp: r.whatsapp,
    eventSlug: one(r.events)!.slug,
    tierName: one(r.ticket_tiers)!.name,
    paymentStatus: one(r.orders)?.payment_status ?? "PENDING",
    ticketCode: r.ticket_code,
    checkedInAt: r.checked_in_at,
  }));

  const orderRows = (orders.data ?? []).map((o): AdminOrder => ({
    orderCode: o.order_code,
    orderType: o.order_type,
    buyerName: o.buyer_name,
    amountTotalIdr: o.amount_total_idr,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
    merchQuantity: (o.order_items ?? [])
      .filter((i: { product_id: string | null }) => i.product_id)
      .reduce((sum: number, i: { quantity: number }) => sum + i.quantity, 0),
    donationCampaign: one(o.donations)?.campaign ?? null,
    createdAt: o.created_at,
  }));

  return { participants, orders: orderRows };
}
