"use server";

// Real replacements for the registration and marketplace mocks: same names, inputs and
// CheckoutResult output, so wiring up (DV07) only changes the imports.

import {
  CreateMarketplaceOrderSchema,
  CreateWebinarRegistrationSchema,
  CreateYcrGroupSchema,
  CreateYcrRegistrationSchema,
  ProductCategorySchema,
  type CreateMarketplaceOrderInput,
  type CreateWebinarRegistrationInput,
  type CreateYcrGroupInput,
  type CreateYcrRegistrationInput,
  type Member,
  type PaidMethod,
  type ProductCategory,
  type ProductSummary,
} from "@/lib/contracts";
import {
  PAYMENT_WINDOW_MS,
  db,
  newOrderCode,
  refusal,
  registrationModeAt,
  rpc,
  startPayment,
  ticketPrice,
  type CheckoutResult,
  type PaymentLine,
  type RegistrationMode,
} from "./payments.service";

// Event slugs and tier names as in docs/ARCHITECTURE.md section 4 (Sean's 0001 seeds them).
const TIERS = {
  webinar: { eventSlug: "webinar", tierName: "Webinar" },
  ycr: { eventSlug: "ycr", tierName: "YCR Standard" },
  ycrGroup: { eventSlug: "ycr", tierName: "YCR Group" },
} as const;

const INVALID: CheckoutResult = { ok: false, message: "Check your details and try again." };
const CLOSED: CheckoutResult = {
  ok: false,
  message: "This registration isn't open right now. Reload the page to see the current one.",
};

async function registerMembers(
  mode: RegistrationMode,
  tier: (typeof TIERS)[keyof typeof TIERS],
  members: Member[],
  method: PaidMethod,
): Promise<CheckoutResult> {
  // The form follows the visitor's clock, which can be wrong.
  if (registrationModeAt(Date.now()) !== mode) return CLOSED;

  const price = ticketPrice(mode, members.length);
  const leader = members[0];
  const orderCode = newOrderCode();
  const expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MS);

  try {
    await rpc("register_ycr_group", {
      p_event_slug: tier.eventSlug,
      p_tier_name: tier.tierName,
      p_members: members,
      p_order: {
        order_code: orderCode,
        order_type: "EVENT_TICKET",
        buyer_name: leader.fullName,
        buyer_email: leader.email,
        buyer_whatsapp: leader.whatsapp,
        amount_subtotal_idr: price.subtotalIdr,
        amount_discount_idr: price.discountIdr,
        amount_total_idr: price.totalIdr,
        payment_method: method,
        expires_at: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    return refusal(error);
  }

  return startPayment({
    orderCode,
    orderType: "EVENT_TICKET",
    amountIdr: price.totalIdr,
    method,
    customer: { name: leader.fullName, email: leader.email, whatsapp: leader.whatsapp },
    lines: [{ name: `${tier.tierName} registration`, price: price.perPersonIdr, quantity: members.length }],
    expiresAt,
  });
}

export async function registerWebinar(input: CreateWebinarRegistrationInput): Promise<CheckoutResult> {
  const parsed = CreateWebinarRegistrationSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  return registerMembers("webinar", TIERS.webinar, [parsed.data.member], parsed.data.paymentMethod);
}

export async function registerYcr(input: CreateYcrRegistrationInput): Promise<CheckoutResult> {
  const parsed = CreateYcrRegistrationSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  return registerMembers("ycr", TIERS.ycr, [parsed.data.member], parsed.data.paymentMethod);
}

export async function registerYcrGroup(input: CreateYcrGroupInput): Promise<CheckoutResult> {
  const parsed = CreateYcrGroupSchema.safeParse(input);
  if (!parsed.success) return INVALID;
  return registerMembers("ycr", TIERS.ycrGroup, parsed.data.members, parsed.data.paymentMethod);
}

export async function createMarketplaceOrder(input: CreateMarketplaceOrderInput): Promise<CheckoutResult> {
  const parsed = CreateMarketplaceOrderSchema.safeParse(input);
  if (!parsed.success) return INVALID;

  const { buyerName, buyerEmail, buyerWhatsapp, paymentMethod, items } = parsed.data;
  const orderCode = newOrderCode();
  const expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MS);

  // The database prices the cart from the products table and reserves the stock.
  let order: { total: number; items: PaymentLine[] };
  try {
    order = await rpc("create_marketplace_order", {
      p_items: items,
      p_order: {
        order_code: orderCode,
        buyer_name: buyerName,
        buyer_email: buyerEmail,
        buyer_whatsapp: buyerWhatsapp,
        payment_method: paymentMethod,
        expires_at: expiresAt.toISOString(),
      },
    });
  } catch (error) {
    return refusal(error);
  }

  return startPayment({
    orderCode,
    orderType: "MARKETPLACE",
    amountIdr: order.total,
    method: paymentMethod,
    customer: { name: buyerName, email: buyerEmail, whatsapp: buyerWhatsapp },
    lines: order.items.map(({ name, price, quantity }) => ({ name, price, quantity })),
    expiresAt,
  });
}

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  price_idr: number;
  stock_available: number;
  image_url: string | null;
  product_variants: { label: string; sort_order: number }[];
}

export async function getMarketplaceProducts(category: ProductCategory | null): Promise<ProductSummary[]> {
  // A server action's argument can be forged, and this query runs with the service key.
  const filter = category ? `&category=eq.${ProductCategorySchema.parse(category)}` : "";
  const rows = await db<ProductRow[]>(
    "products?select=id,slug,name,category,price_idr,stock_available,image_url,product_variants(label,sort_order)" +
      `&is_active=eq.true&order=sort_order${filter}`,
  );

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    priceIdr: row.price_idr,
    stockAvailable: row.stock_available,
    imageUrl: row.image_url,
    variantLabels: [...row.product_variants]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((variant) => variant.label),
  }));
}
