"use server";

import { db } from "@/services/payments.service";
import type { OrderStatus } from "./order-status";

// Orders can only be read with the service key, so the browser asks the server instead of subscribing.
// shortcut: polls, not Realtime; switch to a Realtime channel if Keane adds a read policy for order codes.
export async function getOrderStatus(orderCode: string): Promise<OrderStatus | null> {
  if (!/^YCR-\d{4}-[0-9A-F]{8}$/.test(orderCode)) return null;
  const rows = await db<{ payment_status: OrderStatus }[]>(
    `orders?order_code=eq.${orderCode}&select=payment_status`,
  );
  return rows[0]?.payment_status ?? null;
}
