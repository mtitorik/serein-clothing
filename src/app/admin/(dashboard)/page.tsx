import { eq } from "drizzle-orm";
import { db } from "@/db";
import { staffDashboardLayouts } from "@/db/schema";
import { getCurrentAdmin } from "@/lib/admin-auth";
import {
  DEFAULT_DASHBOARD_LAYOUT,
  mergeDashboardLayout,
  type DashboardWidgetId,
} from "@/lib/dashboard-layout";
import { getCommandCenterData } from "@/modules/analytics/command-center.service";
import { getSystemHealthSummary } from "@/modules/health/health.service";
import { OverviewClient } from "@/components/admin/overview/overview-client";
import type {
  CommandCenterPayload,
  OverviewHealthSnapshot,
} from "@/components/admin/overview/overview-types";

export default async function AdminCommandCenterPage() {
  const session = await getCurrentAdmin();
  let initialLayout = DEFAULT_DASHBOARD_LAYOUT;

  if (session?.user.id) {
    const [row] = await db
      .select()
      .from(staffDashboardLayouts)
      .where(eq(staffDashboardLayouts.staffUserId, session.user.id))
      .limit(1);
    initialLayout = mergeDashboardLayout(row?.layoutJson ?? null);
  }

  const visibleWidgets = initialLayout.widgets
    .filter((w) => !w.hidden)
    .map((w) => w.id as DashboardWidgetId);
  const widgetSet = new Set<DashboardWidgetId>(visibleWidgets);
  const needsHealth = widgetSet.has("traffic_overview");

  const [initialDataRaw, initialHealthRaw] = await Promise.all([
    getCommandCenterData({ days: 30, widgetSet }).catch(() => null),
    needsHealth
      ? getSystemHealthSummary({
          surface: "all",
          range: "24h",
          includeStorefrontPing: false,
        }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const initialData = initialDataRaw
    ? (JSON.parse(JSON.stringify(initialDataRaw)) as CommandCenterPayload)
    : null;
  const initialHealthSnap = initialHealthRaw
    ? (JSON.parse(JSON.stringify(initialHealthRaw)) as OverviewHealthSnapshot)
    : null;

  return (
    <OverviewClient
      initialLayout={initialLayout}
      initialData={initialData}
      initialHealthSnap={initialHealthSnap}
    />
  );
}
