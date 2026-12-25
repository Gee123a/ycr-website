import { isValidCallbackSignature, rpc, type TripayCallback } from "@/services/payments.service";

// Tripay payment callback. The only place an order may become PAID (AGENTS.md rule 5).
// Every attempt is logged; the status change itself is idempotent in apply_payment_status.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-callback-signature") ?? "";
  const privateKey = process.env.PAYMENT_GATEWAY_PRIVATE_KEY;
  const isValid = Boolean(privateKey) && isValidCallbackSignature(rawBody, signature, privateKey!);

  let payload: Partial<TripayCallback> | null = null;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = null;
  }

  await rpc("log_payment_callback", {
    p_order_code: payload?.merchant_ref ?? null,
    p_payload: payload ?? { unparsed: rawBody.slice(0, 10_000) },
    p_signature: signature || null,
    p_is_valid: isValid,
  }).catch((error) => console.error("Payment log failed", error));

  if (!isValid) return Response.json({ success: false, message: "Invalid signature" }, { status: 401 });

  // Tripay also sends non-payment events on this URL; acknowledge and ignore them.
  if (request.headers.get("x-callback-event") !== "payment_status" || !payload?.merchant_ref) {
    return Response.json({ success: true });
  }

  try {
    const result = await rpc<string>("apply_payment_status", {
      p_order_code: payload.merchant_ref,
      p_reference: payload.reference ?? null,
      p_status: payload.status ?? "",
    });
    if (result === "NOT_FOUND" || result === "REFERENCE_MISMATCH") {
      console.warn("Payment callback did not match an order", payload.merchant_ref, result);
    }
  } catch (error) {
    // A 5xx makes Tripay retry, which is safe because the update is idempotent.
    console.error("Payment status update failed", payload.merchant_ref, error);
    return Response.json({ success: false }, { status: 500 });
  }

  return Response.json({ success: true });
}
