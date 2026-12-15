"use server";

// Backend only: there is no public donation page. Kept ready for the marketplace checkout.

import { CreateDonationSchema, type CreateDonationInput } from "@/lib/contracts";
import {
  PAYMENT_WINDOW_MS,
  newOrderCode,
  refusal,
  rpc,
  startPayment,
  type CheckoutResult,
} from "./payments.service";

export async function createDonation(input: CreateDonationInput): Promise<CheckoutResult> {
  const parsed = CreateDonationSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check your details and try again." };

  const { campaign, amountIdr, donorName, donorEmail, donorWhatsapp, isAnonymous, message, paymentMethod } =
    parsed.data;
  const orderCode = newOrderCode();
  const expiresAt = new Date(Date.now() + PAYMENT_WINDOW_MS);

  try {
    await rpc("create_donation", {
      p_order: {
        order_code: orderCode,
        buyer_name: donorName,
        buyer_email: donorEmail,
        buyer_whatsapp: donorWhatsapp,
        amount_subtotal_idr: amountIdr,
        amount_discount_idr: 0,
        amount_total_idr: amountIdr,
        payment_method: paymentMethod,
        expires_at: expiresAt.toISOString(),
      },
      p_donation: { campaign, donor_name: donorName, is_anonymous: isAnonymous, message },
    });
  } catch (error) {
    return refusal(error);
  }

  return startPayment({
    orderCode,
    orderType: "DONATION",
    amountIdr,
    method: paymentMethod,
    customer: { name: donorName, email: donorEmail, whatsapp: donorWhatsapp },
    lines: [{ name: `Donation (${campaign})`, price: amountIdr, quantity: 1 }],
    expiresAt,
  });
}
