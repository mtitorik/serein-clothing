import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildCorsHeaders,
  getClientIp,
  requirePublishableApiKey,
} from "@/lib/api-auth";
import { handleApiError, ok } from "@/lib/api-response";
import { normalizePhone } from "@/lib/phone";
import { enforceRateLimit } from "@/lib/rate-limit";
import { getStoreSettings } from "@/modules/cms/cms.service";
import { getWalletSummaryByPhone } from "@/modules/wallet/wallet.service";

const schema = z.object({
  phone: z.string().min(8).max(32),
});

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(req) });
}

/**
 * Lightweight background check for whether a phone number has any
 * available Loyalty Coins or Store Credit to redeem at checkout.
 * Does not expose wallet transaction history.
 */
export async function POST(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  try {
    requirePublishableApiKey(req);
    enforceRateLimit({
      key: `wallet-lookup:ip:${getClientIp(req)}`,
      limit: 12,
      windowMs: 5 * 60 * 1000,
    });
    const body = schema.parse(await req.json());
    const normalizedPhone = normalizePhone(body.phone);
    enforceRateLimit({
      key: `wallet-lookup:phone:${normalizedPhone}`,
      limit: 6,
      windowMs: 5 * 60 * 1000,
    });
    const [summary, settings] = await Promise.all([
      getWalletSummaryByPhone(body.phone),
      getStoreSettings(),
    ]);
    const creditBalance = Number.parseFloat(summary.creditBalance) || 0;
    const coinBalance = Number(summary.coinBalance) || 0;
    const coinRedemptionValue =
      Number.parseFloat(settings.coinRedemptionValue) || 1;
    const coinValueInCurrency =
      Math.round(coinBalance * coinRedemptionValue * 100) / 100;

    return ok(
      {
        phone: summary.phone,
        hasBalance: creditBalance > 0 || coinBalance > 0,
        creditBalance,
        coinBalance,
        coinValueInCurrency,
        coinRedemptionValue,
      },
      200,
      headers
    );
  } catch (err) {
    return handleApiError(err, headers);
  }
}
