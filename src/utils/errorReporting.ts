import { getApiBaseUrl } from "@/config/getApiBaseUrl";

interface ReportOptions {
  fatal?: boolean;
  componentStack?: string;
  tags?: Record<string, string>;
  extra?: Record<string, unknown>;
}

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    name: "UnknownError",
    message: typeof error === "string" ? error : "Unknown error",
  };
}

export async function reportAppError(error: unknown, options: ReportOptions = {}) {
  const normalized = normalizeError(error);

  try {
    await fetch(`${getApiBaseUrl()}/telemetry/mobile-errors`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...normalized,
        fatal: options.fatal ?? false,
        componentStack: options.componentStack,
        tags: options.tags,
        extra: options.extra,
      }),
    });
  } catch {
    // Swallow reporting failures so the app never crashes while trying to log.
  }
}
