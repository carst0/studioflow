import test from "node:test";
import assert from "node:assert/strict";

test("refreshes tokens and retries the original request on 401", async () => {
  const { createApiClient } = await import("./coreClient");
  const { api, configureApiAuth } = createApiClient({
    baseUrl: "https://api.example.com/api/v1",
    timeoutMs: 1000,
  });

  let accessToken: string | null = "stale-token";
  let refreshToken: string | null = "refresh-token";
  let refreshFailed = false;
  let callCount = 0;

  configureApiAuth({
    getToken: async () => accessToken,
    setToken: async (token) => {
      accessToken = token;
    },
    getRefreshToken: async () => refreshToken,
    setRefreshToken: async (token) => {
      refreshToken = token;
    },
    onTokenRefreshFailed: () => {
      refreshFailed = true;
    },
  });

  global.fetch = (async (input: string | URL) => {
    callCount += 1;
    const url = String(input);

    if (url.endsWith("/auth/refresh")) {
      return new Response(
        JSON.stringify({
          data: {
            token: "fresh-token",
            refreshToken: "fresh-refresh-token",
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (callCount === 1) {
      return new Response(
        JSON.stringify({ code: "unauthorized", message: "expired" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", "x-request-id": "req-401" },
        }
      );
    }

    return new Response(JSON.stringify({ data: { ok: true } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const response = await api.get<{ data: { ok: boolean } }>("/clients");

  assert.deepEqual(response, { data: { ok: true } });
  assert.equal(accessToken, "fresh-token");
  assert.equal(refreshToken, "fresh-refresh-token");
  assert.equal(refreshFailed, false);
});

test("normalizes non-JSON API failures", async () => {
  const { createApiClient, ApiClientError } = await import("./coreClient");
  const { api, configureApiAuth } = createApiClient({
    baseUrl: "https://api.example.com/api/v1",
    timeoutMs: 1000,
  });

  configureApiAuth({
    getToken: async () => null,
    setToken: async () => undefined,
    getRefreshToken: async () => null,
    setRefreshToken: async () => undefined,
    onTokenRefreshFailed: () => undefined,
  });

  global.fetch = (async () =>
    new Response("Bad gateway", {
      status: 502,
      headers: { "Content-Type": "text/plain", "x-request-id": "req-502" },
    })) as typeof fetch;

  await assert.rejects(
    () => api.get("/payments"),
    (error: unknown) =>
      error instanceof ApiClientError &&
      error.kind === "http" &&
      error.message === "Bad gateway" &&
      error.requestId === "req-502"
  );
});
