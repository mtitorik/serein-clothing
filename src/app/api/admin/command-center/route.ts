import { type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { handleApiError, ok } from "@/lib/api-response";
import {
  getCommandCenterData,
  parseRequestedWidgets,
  type AttentionItem,
} from "@/modules/analytics/command-center.service";

export type { AttentionItem };

export async function GET(req: NextRequest) {
  try {
    await requireAdminApi(req, { resource: "analytics", action: "read" });
    const sp = req.nextUrl.searchParams;
    const daysParam = Number(sp.get("days") ?? "30");
    const forceFresh = sp.get("fresh") === "1";
    const widgetSet = parseRequestedWidgets(sp.get("widgets"));

    const payload = await getCommandCenterData({
      days: daysParam,
      widgetSet,
      forceFresh,
    });

    return ok(payload);
  } catch (err) {
    return handleApiError(err);
  }
}
