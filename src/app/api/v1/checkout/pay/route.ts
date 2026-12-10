import { type NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import {
  buildCorsHeaders,
  getClientIp,
  requirePublishableApiKey,
} from "@/lib/api-auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { normalizePhone } from "@/lib/phone";
import { enforceRateLimit } from "@/lib/rate-limit";
import { handlePaymentWebhook } from "@/modules/checkout/checkout.service";

const paySchema = z.object({
  orderNumber: z.string().min(3).max(40),
  phone: z.string().min(8).max(32),
  paymentType: z.enum(["delivery_fee", "full_online"]),
  gateway: z.enum(["bkash", "nagad", "card", "sslcommerz"]).default("bkash"),
});

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(req) });
}

export async function POST(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  try {
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_DEMO_PAYMENT_SIMULATION !== "true"
    ) {
      throw new AppError(
        "Direct payment simulation is disabled in production; use signed payment gateway webhooks.",
        403,
        "PAYMENT_SIMULATION_DISABLED"
      );
    }
    requirePublishableApiKey(req);
    const ip = getClientIp(req);
    enforceRateLimit({
      key: `checkout-pay:ip:${ip}`,
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });

    const body = paySchema.parse(await req.json());
    const normalizedPhone = normalizePhone(body.phone);

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, body.orderNumber.trim()))
      .limit(1);

    if (!order || order.customerPhone !== normalizedPhone) {
      throw new AppError(
        "Order not found for the provided order number and phone",
        404,
        "ORDER_NOT_FOUND"
      );
    }

    const result = await handlePaymentWebhook({
      provider: body.gateway,
      eventId: `sf-pay-${order.orderNumber}-${body.paymentType}-${Date.now()}`,
      eventType:
        body.paymentType === "delivery_fee"
          ? "delivery_fee_paid"
          : "payment_succeeded",
      orderNumber: order.orderNumber,
      rawPayload: {
        source: "storefront_checkout",
        gateway: body.gateway,
        paymentType: body.paymentType,
      },
      ipAddress: ip,
    });

    return ok({ order: result.order ?? order }, 200, headers);
  } catch (err) {
    return handleApiError(err, headers);
  }
}
