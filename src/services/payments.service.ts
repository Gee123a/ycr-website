import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  DISCOUNT_TIER_10,
  DISCOUNT_TIER_5,
  PRICE_WEBINAR_IDR,
  PRICE_YCR_INDIVIDUAL_IDR,
  YCR_OPENS_AT,
} from "@/lib/constants";
import type { CheckoutSessionResponse, OrderType, PaidMethod } from "@/lib/contracts";

// Tripay closed payments. The method codes in PaidMethodSchema are Tripay's own codes.
// Server only: reads the private key. Never import this from a client component.
// Env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PAYMENT_GATEWAY_API_KEY,
// PAYMENT_GATEWAY_PRIVATE_KEY, PAYMENT_GATEWAY_MERCHANT_CODE, and optionally
// PAYMENT_GATEWAY_BASE_URL (defaults to the Tripay sandbox; production is https://tripay.co.id/api).

export const PAYMENT_WINDOW_MS = 15 * 60 * 1000;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const gatewayUrl = () => process.env.PAYMENT_GATEWAY_BASE_URL ?? "https://tripay.co.id/api-sandbox";

// Pricing ------------------------------------------------------------------

export type RegistrationMode = "webinar" | "ycr";

export function registrationModeAt(nowMs: number): RegistrationMode {
  return nowMs < YCR_OPENS_AT ? "webinar" : "ycr";
}

// Server-side price from src/lib/constants.ts; the browser's numbers are never trusted.
export function ticketPrice(mode: RegistrationMode, people: number) {
  const base = mode === "webinar" ? PRICE_WEBINAR_IDR : PRICE_YCR_INDIVIDUAL_IDR;
  const discountRate = mode === "webinar" ? 0 : people >= 10 ? DISCOUNT_TIER_10 : people >= 5 ? DISCOUNT_TIER_5 : 0;
  const perPersonIdr = Math.round(base * (1 - discountRate));
  const subtotalIdr = base * people;
  const totalIdr = perPersonIdr * people;
  return { subtotalIdr, discountIdr: subtotalIdr - totalIdr, perPersonIdr, totalIdr };
}

// Signatures ---------------------------------------------------------------

export function hmacSha256(data: string, key: string): string {
  return createHmac("sha256", key).update(data).digest("hex");
}

// Signature Tripay expects on POST /transaction/create.
export function transactionSignature(merchantCode: string, merchantRef: string, amount: number, privateKey: string) {
  return hmacSha256(merchantCode + merchantRef + amount, privateKey);
}

// Tripay signs the raw callback body; compare in constant time so the check leaks nothing.
export function isValidCallbackSignature(rawBody: string, signature: string, privateKey: string): boolean {
  const expected = Buffer.from(hmacSha256(rawBody, privateKey));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function newOrderCode(now = new Date()): string {
  return `YCR-${now.getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

// Database -----------------------------------------------------------------

// shortcut: plain PostgREST calls with the service-role key, so no new package is needed;
// switch to Sean's src/lib/supabase/admin.ts once it lands.
export async function db<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const response = await fetch(`${env("NEXT_PUBLIC_SUPABASE_URL")}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(body?.message ?? `Database request failed: ${response.status}`);
  return body as T;
}

export function rpc<T = unknown>(fn: string, args: Record<string, unknown>): Promise<T> {
  return db<T>(`rpc/${fn}`, { method: "POST", body: args });
}

// Gateway ------------------------------------------------------------------

export interface TripayCallback {
  reference: string;
  merchant_ref: string;
  status: "PAID" | "UNPAID" | "EXPIRED" | "FAILED" | "REFUND";
}

export interface PaymentLine {
  name: string;
  price: number;
  quantity: number;
}

interface PaymentInstructions {
  reference: string;
  qrImageUrl?: string;
  vaNumber?: string;
  expiresAt: string;
}

interface PaymentRequest {
  orderCode: string;
  orderType: OrderType;
  amountIdr: number;
  method: PaidMethod;
  customer: { name: string; email: string; whatsapp: string };
  lines: PaymentLine[];
  expiresAt: Date;
}

async function createTransaction(order: PaymentRequest): Promise<PaymentInstructions> {
  const merchantCode = env("PAYMENT_GATEWAY_MERCHANT_CODE");
  const response = await fetch(`${gatewayUrl()}/transaction/create`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("PAYMENT_GATEWAY_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      method: order.method,
      merchant_ref: order.orderCode,
      amount: order.amountIdr,
      customer_name: order.customer.name,
      customer_email: order.customer.email,
      customer_phone: order.customer.whatsapp,
      order_items: order.lines,
      expired_time: Math.floor(order.expiresAt.getTime() / 1000),
      signature: transactionSignature(merchantCode, order.orderCode, order.amountIdr, env("PAYMENT_GATEWAY_PRIVATE_KEY")),
    }),
    cache: "no-store",
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(`Tripay refused ${order.orderCode}: ${response.status} ${body?.message ?? ""}`);
  }

  const data = body.data as { reference: string; qr_url?: string; pay_code?: string; expired_time: number };
  return {
    reference: data.reference,
    qrImageUrl: data.qr_url ?? undefined,
    vaNumber: data.pay_code ?? undefined,
    expiresAt: new Date(data.expired_time * 1000).toISOString(),
  };
}

// Checkout -----------------------------------------------------------------

// Same shape as the CheckoutResult the frontend already uses.
export type CheckoutResult = { ok: true; session: CheckoutSessionResponse } | { ok: false; message: string };

// What the buyer sees when the database refuses an order (codes raised in 0002).
const REFUSALS: Record<string, string> = {
  SOLD_OUT: "Sorry, that just sold out. Reload the page to see what's left.",
  UNKNOWN_VARIANT: "One of the sizes or options is no longer available. Reload the page and try again.",
  TIER_NOT_FOUND: "Registration isn't open right now. Please try again later.",
};
const GENERIC_FAILURE = "We couldn't start your payment. Please try again in a moment.";

// Turns an RPC error into a buyer-facing message without leaking database details.
export function refusal(error: unknown): CheckoutResult {
  const message = error instanceof Error ? error.message : "";
  const code = Object.keys(REFUSALS).find((key) => message.includes(key));
  if (!code) console.error("Order RPC failed", error);
  return { ok: false, message: code ? REFUSALS[code] : GENERIC_FAILURE };
}

// Shared by every paid flow: the order already exists as PENDING (seats or stock held). Ask the
// gateway for payment instructions; if anything fails, mark the order FAILED so the hold is released.
export async function startPayment(order: PaymentRequest): Promise<CheckoutResult> {
  try {
    const payment = await createTransaction(order);
    await db(`orders?order_code=eq.${encodeURIComponent(order.orderCode)}`, {
      method: "PATCH",
      body: {
        payment_reference: payment.reference,
        payment_qr_or_va: payment.qrImageUrl ?? payment.vaNumber ?? null,
        expires_at: payment.expiresAt,
      },
    });

    return {
      ok: true,
      session: {
        orderCode: order.orderCode,
        orderType: order.orderType,
        paymentStatus: "PENDING",
        amountTotalIdr: order.amountIdr,
        paymentMethod: order.method,
        qrImageUrl: payment.qrImageUrl,
        vaNumber: payment.vaNumber,
        expiresAt: payment.expiresAt,
      },
    };
  } catch (error) {
    console.error("Payment start failed", order.orderCode, error);
    await rpc("apply_payment_status", { p_order_code: order.orderCode, p_reference: null, p_status: "FAILED" }).catch(
      (releaseError) => console.error("Could not release order", order.orderCode, releaseError),
    );
    return { ok: false, message: GENERIC_FAILURE };
  }
}
