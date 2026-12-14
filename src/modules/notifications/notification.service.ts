import { getStoreSettings } from "@/modules/cms/cms.service";

export type NotificationEvent =
  | "otp_code"
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled"
  | "return_resolved";

export interface NotificationPayload {
  event: NotificationEvent;
  phone?: string | null;
  email?: string | null;
  message: string;
  metadata?: Record<string, unknown>;
}

/**
 * Pluggable SMS/Email notification dispatcher.
 * Checks `store_settings.notificationsConfigJson.notifications` toggles for
 * non-OTP lifecycle events. If `SMS_WEBHOOK_URL` is configured in env, posts
 * JSON `{ phone, message, event, metadata }`; otherwise logs cleanly in dev.
 */
export async function dispatchNotification(
  payload: NotificationPayload
): Promise<{ dispatched: boolean; channel: "webhook" | "console" | "skipped" }> {
  if (payload.event !== "otp_code") {
    const settings = await getStoreSettings();
    const cfg = (
      settings.notificationsConfigJson as {
        notifications?: {
          smsOrderConfirmed?: boolean;
          smsShipped?: boolean;
          smsDelivered?: boolean;
          smsReturnResolved?: boolean;
        };
      } | null
    )?.notifications;

    if (payload.event === "order_confirmed" && cfg?.smsOrderConfirmed === false) {
      return { dispatched: false, channel: "skipped" };
    }
    if (payload.event === "order_shipped" && cfg?.smsShipped === false) {
      return { dispatched: false, channel: "skipped" };
    }
    if (payload.event === "order_delivered" && cfg?.smsDelivered === false) {
      return { dispatched: false, channel: "skipped" };
    }
    if (payload.event === "return_resolved" && cfg?.smsReturnResolved === false) {
      return { dispatched: false, channel: "skipped" };
    }
  }

  const webhookUrl = process.env.SMS_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.SMS_WEBHOOK_SECRET
            ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_SECRET}` }
            : {}),
        },
        body: JSON.stringify(payload),
      });
      return { dispatched: true, channel: "webhook" };
    } catch (err) {
      console.error("[notifications] webhook dispatch failed:", err);
      return { dispatched: false, channel: "webhook" };
    }
  }

  if (process.env.NODE_ENV !== "production") {
    console.info(
      `[notifications:dev] ${payload.event} -> ${payload.phone ?? payload.email ?? "unknown"}: ${payload.message}`
    );
  }
  return { dispatched: true, channel: "console" };
}
