import { type NextRequest, NextResponse } from "next/server";
import { buildCorsHeaders, requirePublishableApiKey } from "@/lib/api-auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { getOptionalCustomerFromRequest } from "@/lib/customer-auth";
import { listCustomerOrdersByPhone } from "@/modules/orders/orders.service";

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: buildCorsHeaders(req) });
}

export async function GET(req: NextRequest) {
  const headers = buildCorsHeaders(req);
  try {
    requirePublishableApiKey(req);
    const customer = getOptionalCustomerFromRequest(req);
    if (!customer?.phone) {
      throw new AppError(
        "Customer authentication required to view order history",
        401,
        "CUSTOMER_AUTH_REQUIRED"
      );
    }
    const list = await listCustomerOrdersByPhone(customer.phone);
    return ok(list, 200, headers);
  } catch (err) {
    return handleApiError(err, headers);
  }
}
