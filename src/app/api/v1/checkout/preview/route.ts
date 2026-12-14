import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import {
  buildCorsHeaders,
  getClientIp,
  requirePublishableApiKey,
} from "@/lib/api-auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getStoreSettings } from "@/modules/cms/cms.service";

const schema = z.object({
  subtotalAmount: z.number().min(0),
  couponCode: z.string().max(64).optional(),
});

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(req) });
}

/**
 * Live checkout pricing preview: validates optional coupon code and calculates
 * discount, free-shipping override, and store-configured exclusive VAT.
 */
export async function POST(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  try {
    requirePublishableApiKey(req);
    enforceRateLimit({
      key: `checkout-preview:ip:${getClientIp(req)}`,
      limit: 40,
      windowMs: 5 * 60 * 1000,
    });

    const body = schema.parse(await req.json());
    const settings = await getStoreSettings();

    let discountAmount = 0;
    let freeShipping = false;
    let appliedCode: string | null = null;

    if (body.couponCode?.trim()) {
      const code = body.couponCode.trim().toUpperCase();
      const [coupon] = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, code))
        .limit(1);

      if (!coupon || !coupon.isActive) {
        throw new AppError(
          `Coupon '${code}' is invalid or inactive`,
          400,
          "INVALID_COUPON"
        );
      }
      const now = new Date();
      if (coupon.startsAt && now < coupon.startsAt) {
        throw new AppError("Coupon is not active yet", 400, "COUPON_NOT_STARTED");
      }
      if (coupon.endsAt && now > coupon.endsAt) {
        throw new AppError("Coupon has expired", 400, "COUPON_EXPIRED");
      }
      if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        throw new AppError(
          "Coupon usage limit has been reached",
          400,
          "COUPON_USAGE_LIMIT_REACHED"
        );
      }
      if (
        coupon.minOrderAmount &&
        body.subtotalAmount < Number.parseFloat(coupon.minOrderAmount)
      ) {
        throw new AppError(
          `Minimum order amount for '${code}' is ${settings.currencySymbol}${coupon.minOrderAmount}`,
          400,
          "COUPON_MIN_ORDER_NOT_MET"
        );
      }

      const rawVal = Number.parseFloat(coupon.discountValue);
      if (coupon.discountType === "percentage") {
        const clampedPct = Math.min(100, Math.max(0, rawVal));
        discountAmount =
          Math.round(((body.subtotalAmount * clampedPct) / 100) * 100) / 100;
      } else if (coupon.discountType === "fixed") {
        discountAmount = Math.min(body.subtotalAmount, Math.max(0, rawVal));
      } else if (coupon.discountType === "free_shipping") {
        freeShipping = true;
      }
      appliedCode = code;
    }

    const taxCfg = (
      settings.notificationsConfigJson as {
        tax?: { vatRatePct?: string; vatInclusive?: boolean };
      } | null
    )?.tax;
    const vatRatePct = Number.parseFloat(taxCfg?.vatRatePct ?? "0") || 0;
    const exclusiveVat =
      vatRatePct > 0 && !taxCfg?.vatInclusive
        ? Math.round(
            ((Math.max(0, body.subtotalAmount - discountAmount) * vatRatePct) /
              100) *
              100
          ) / 100
        : 0;

    return ok(
      {
        couponCode: appliedCode,
        discountAmount,
        freeShipping,
        vatRatePct,
        exclusiveVat,
      },
      200,
      headers
    );
  } catch (err) {
    return handleApiError(err, headers);
  }
}
