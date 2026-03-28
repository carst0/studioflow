import { ApiError, ApiResponse } from "../types";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface RequestOptions {
  method: HttpMethod;
  path: string;
  body?: Record<string, unknown>;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  skipAuth?: boolean;
}

type ApiClientErrorKind = "timeout" | "network" | "http" | "invalid_response";

export class ApiClientError extends Error {
  constructor(
    public kind: ApiClientErrorKind,
    public status: number,
    public code: string,
    message?: string,
    public details?: Record<string, string[]>,
    public requestId?: string,
    public rawBody?: string,
  ) {
    super(message ?? `API Error ${status}: ${code}`);
    this.name = "ApiClientError";
  }
}

type AuthConfig = {
  getToken: () => Promise<string | null>;
  setToken: (token: string | null) => Promise<void>;
  getRefreshToken: () => Promise<string | null>;
  setRefreshToken: (token: string | null) => Promise<void>;
  onTokenRefreshFailed: () => void;
};

export function createApiClient(config: { baseUrl: string; timeoutMs: number }) {
  let getToken: (() => Promise<string | null>) | null = null;
  let setToken: ((token: string | null) => Promise<void>) | null = null;
  let getRefreshToken: (() => Promise<string | null>) | null = null;
  let setRefreshToken: ((token: string | null) => Promise<void>) | null = null;
  let onTokenRefreshFailed: (() => void) | null = null;

  function configureApiAuth(authConfig: AuthConfig) {
    getToken = authConfig.getToken;
    setToken = authConfig.setToken;
    getRefreshToken = authConfig.getRefreshToken;
    setRefreshToken = authConfig.setRefreshToken;
    onTokenRefreshFailed = authConfig.onTokenRefreshFailed;
  }

  function withTimeout(timeoutMs: number) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    return {
      signal: controller.signal,
      clear() {
        clearTimeout(timeoutId);
      },
    };
  }

  async function parseResponseBody<T>(res: Response): Promise<{
    parsed: T | ApiError | null;
    rawText: string | null;
  }> {
    const text = await res.text();

    if (!text) {
      return { parsed: null, rawText: null };
    }

    try {
      return {
        parsed: JSON.parse(text) as T | ApiError,
        rawText: text,
      };
    } catch {
      return {
        parsed: null,
        rawText: text,
      };
    }
  }

  async function attemptTokenRefresh(): Promise<boolean> {
    if (!getRefreshToken || !setToken || !setRefreshToken) {
      return false;
    }

    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        return false;
      }

      const timeout = withTimeout(config.timeoutMs);
      const res = await fetch(`${config.baseUrl}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        signal: timeout.signal,
      });
      timeout.clear();

      if (!res.ok) {
        return false;
      }

      const { parsed } = await parseResponseBody<ApiResponse<{ token: string; refreshToken: string }>>(res);
      const authPayload =
        parsed && typeof parsed === "object" && "data" in parsed
          ? (parsed as ApiResponse<{ token: string; refreshToken: string }>).data
          : null;

      if (!authPayload?.token || !authPayload.refreshToken) {
        return false;
      }

      await setToken(authPayload.token);
      await setRefreshToken(authPayload.refreshToken);
      return true;
    } catch {
      return false;
    }
  }

  async function request<T>(options: RequestOptions): Promise<T> {
    const { method, path, body, query, headers = {}, skipAuth = false } = options;

    let url = `${config.baseUrl}${path}`;
    if (query) {
      const params = new URLSearchParams();
      Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined) {
          params.append(key, String(value));
        }
      });

      const search = params.toString();
      if (search) {
        url += `?${search}`;
      }
    }

    if (!skipAuth && getToken) {
      const token = await getToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    if (body) {
      headers["Content-Type"] = "application/json";
    }

    const timeout = withTimeout(config.timeoutMs);
    let res: Response;

    try {
      res = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: timeout.signal,
      });
    } catch (error) {
      timeout.clear();

      if (error instanceof Error && error.name === "AbortError") {
        throw new ApiClientError("timeout", 0, "timeout", "The request timed out");
      }

      throw new ApiClientError("network", 0, "network_error", "Unable to reach the server");
    }

    timeout.clear();

    if (res.status === 401 && !skipAuth) {
      const refreshed = await attemptTokenRefresh();
      if (refreshed) {
        return request({ ...options, skipAuth: false });
      }

      await setToken?.(null);
      await setRefreshToken?.(null);
      onTokenRefreshFailed?.();

      throw new ApiClientError(
        "http",
        401,
        "unauthorized",
        "Your session has expired. Please sign in again.",
        undefined,
        res.headers.get("x-request-id") ?? undefined,
      );
    }

    if (res.status === 204) {
      return undefined as T;
    }

    const { parsed, rawText } = await parseResponseBody<T>(res);

    if (!res.ok) {
      const error =
        parsed && typeof parsed === "object" && "code" in parsed
          ? (parsed as ApiError)
          : undefined;

      const fallbackMessage = rawText?.trim()
        ? rawText.trim().slice(0, 300)
        : `Request failed with status ${res.status}`;

      throw new ApiClientError(
        "http",
        res.status,
        error?.code ?? "request_failed",
        error?.message ?? fallbackMessage,
        error?.details,
        res.headers.get("x-request-id") ?? undefined,
        rawText ?? undefined,
      );
    }

    if (parsed === null && rawText) {
      throw new ApiClientError(
        "invalid_response",
        res.status,
        "invalid_response",
        "The server returned an unexpected non-JSON response",
        undefined,
        res.headers.get("x-request-id") ?? undefined,
        rawText,
      );
    }

    return parsed as T;
  }

  return {
    configureApiAuth,
    api: {
      get: <T>(path: string, query?: RequestOptions["query"]) =>
        request<T>({ method: "GET", path, query }),
      post: <T>(path: string, body?: Record<string, unknown>) =>
        request<T>({ method: "POST", path, body }),
      put: <T>(path: string, body?: Record<string, unknown>) =>
        request<T>({ method: "PUT", path, body }),
      patch: <T>(path: string, body?: Record<string, unknown>) =>
        request<T>({ method: "PATCH", path, body }),
      delete: <T>(path: string) =>
        request<T>({ method: "DELETE", path }),
    },
  };
}
