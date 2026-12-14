import { type NextRequest } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getClientIp } from "@/lib/api-auth";
import { handleApiError, ok } from "@/lib/api-response";
import { storeSettingsUpdateSchema } from "@/modules/cms/cms.schemas";
import { getStoreSettings, updateStoreSettings } from "@/modules/cms/cms.service";

const SECRET_MASK = "••••••••";

function redactCourierSecrets<T extends { notificationsConfigJson?: unknown }>(
  settings: T
): T {
  const cfg = settings.notificationsConfigJson as
    | { couriers?: Record<string, unknown>; [key: string]: unknown }
    | null
    | undefined;
  if (!cfg?.couriers) return settings;
  return {
    ...settings,
    notificationsConfigJson: {
      ...cfg,
      couriers: {
        ...cfg.couriers,
        ...(cfg.couriers.steadfastKey ? { steadfastKey: SECRET_MASK } : {}),
        ...(cfg.couriers.redxToken ? { redxToken: SECRET_MASK } : {}),
      },
    },
  };
}

export async function GET(req: NextRequest) {
  try {
    await requireAdminApi(req, { resource: "settings", action: "read" });
    const settings = await getStoreSettings();
    return ok(redactCourierSecrets(settings));
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdminApi(req, { resource: "settings", action: "update" });
    const body = storeSettingsUpdateSchema.parse(await req.json());

    // Preserve stored courier secrets when masked placeholder is submitted back
    if (body.notificationsConfigJson) {
      const incoming = body.notificationsConfigJson as {
        couriers?: Record<string, unknown>;
        [key: string]: unknown;
      };
      if (
        incoming.couriers?.steadfastKey === SECRET_MASK ||
        incoming.couriers?.redxToken === SECRET_MASK
      ) {
        const current = await getStoreSettings();
        const curCouriers = (
          current.notificationsConfigJson as {
            couriers?: Record<string, unknown>;
          } | null
        )?.couriers;
        incoming.couriers = {
          ...incoming.couriers,
          ...(incoming.couriers.steadfastKey === SECRET_MASK
            ? { steadfastKey: curCouriers?.steadfastKey ?? "" }
            : {}),
          ...(incoming.couriers.redxToken === SECRET_MASK
            ? { redxToken: curCouriers?.redxToken ?? "" }
            : {}),
        };
      }
    }

    const updated = await updateStoreSettings(body, {
      staffUserId: admin.user.id,
      ipAddress: getClientIp(req),
    });
    return ok(redactCourierSecrets(updated));
  } catch (err) {
    return handleApiError(err);
  }
}
