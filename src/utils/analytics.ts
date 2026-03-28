import { getApiBaseUrl } from "@/config/getApiBaseUrl";

type AnalyticsEvent = {
  name: string;
  screen?: string;
  category?: string;
  properties?: Record<string, unknown>;
};

export async function trackEvent(event: AnalyticsEvent) {
  try {
    await fetch(`${getApiBaseUrl()}/telemetry/mobile-events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(event),
    });
  } catch {
    // Analytics must never block user flows.
  }
}
