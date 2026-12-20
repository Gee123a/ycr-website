import { getOrderStatus } from "./order-status-action";

export type OrderStatus = "PENDING" | "PAID" | "EXPIRED" | "FAILED";

const POLL_MS = 3000;

// Asks the server until the order leaves PENDING. A failed check is skipped and tried again.
export function watchOrderStatus(orderCode: string, onStatus: (status: OrderStatus) => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  let isStopped = false;

  async function check() {
    try {
      const status = await getOrderStatus(orderCode);
      if (isStopped) return;
      if (status && status !== "PENDING") return onStatus(status);
    } catch {}
    if (!isStopped) timer = setTimeout(check, POLL_MS);
  }

  timer = setTimeout(check, POLL_MS);
  return () => {
    isStopped = true;
    clearTimeout(timer);
  };
}
