import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildCorsHeaders,
  getClientIp,
  requirePublishableApiKey,
} from "@/lib/api-auth";
import { handleApiError, ok } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { cancelCustomerOrder } from "@/modules/orders/orders.service";

const schema = z.object({
  orderNumber: z.string().min(3).max(64),
  phone: z.string().min(8).max(32),
});

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(req) });
}

/**
 * Customer self-cancellation for unpaid / unconfirmed orders
 * (`pending` or `pending_delivery_fee`). Atomically restores stock,
 * releases reservations, and refunds any spent wallet credit & coins.
 */
export async function POST(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  try {
    requirePublishableApiKey(req);
    enforceRateLimit({
      key: `order-cancel:ip:${getClientIp(req)}`,
      limit: 10,
      windowMs: 10 * 60 * 1000,
    });
    const body = schema.parse(await req.json());
    const cancelled = await cancelCustomerOrder(body, getClientIp(req));
    return ok(cancelled, 200, headers);
  } catch (err) {
    return handleApiError(err, headers);
  }
}
