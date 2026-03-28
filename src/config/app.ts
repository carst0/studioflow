// ─── App Configuration ─────────────────────────────────────
// Centralized config — no magic strings scattered through the codebase.

export const APP_CONFIG = {
  name: "Studioflow",
  version: "0.1.0",
  api: {
    /** Prefer importing `getApiBaseUrl` from `@/config/getApiBaseUrl` — kept for docs / future use */
    baseUrl: __DEV__
      ? "http://localhost:3000/api/v1"
      : "https://api.studioflow.app/v1",
    timeout: 15000,
  },
  auth: {
    tokenKey: "sf_auth_token",
    refreshTokenKey: "sf_refresh_token",
    userKey: "sf_user",
  },
  pagination: {
    defaultPageSize: 20,
  },
  loyalty: {
    tiers: [
      { tier: "bronze" as const, minPoints: 0, maxPoints: 999, discountPercent: 5 },
      { tier: "silver" as const, minPoints: 1000, maxPoints: 1999, discountPercent: 10 },
      { tier: "gold" as const, minPoints: 2000, maxPoints: 3999, discountPercent: 15 },
      { tier: "platinum" as const, minPoints: 4000, maxPoints: null, discountPercent: 20 },
    ],
    maxPoints: 5000,
  },
  scheduling: {
    slotDurationMinutes: 15,
    dayStartHour: 8,
    dayEndHour: 18,
    bufferMinutes: 0,
  },
} as const;
