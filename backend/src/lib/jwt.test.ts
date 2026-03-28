import test from "node:test";
import assert from "node:assert/strict";

test("signs and verifies access tokens", async () => {
  process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/studioflow";
  process.env.JWT_SECRET ??= "test-secret-12345678901234567890123456789012";
  process.env.JWT_REFRESH_SECRET ??= "refresh-secret-1234567890123456789012345678";

  const { signAccessToken, verifyAccessToken } = await import("./jwt");

  const token = signAccessToken({
    userId: "user-1",
    businessId: "business-1",
    role: "owner",
  });

  const payload = verifyAccessToken(token);
  assert.equal(payload.userId, "user-1");
  assert.equal(payload.businessId, "business-1");
  assert.equal(payload.role, "owner");
});

test("parses shorthand duration strings", async () => {
  process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/studioflow";
  process.env.JWT_SECRET ??= "test-secret-12345678901234567890123456789012";
  process.env.JWT_REFRESH_SECRET ??= "refresh-secret-1234567890123456789012345678";

  const { parseDuration } = await import("./jwt");

  assert.equal(parseDuration("15m"), 15 * 60 * 1000);
  assert.equal(parseDuration("7d"), 7 * 24 * 60 * 60 * 1000);
});
