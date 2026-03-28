import test from "node:test";
import assert from "node:assert/strict";
import { canManageUser } from "./rbac";

test("owner can manage every role", () => {
  assert.equal(canManageUser("owner", "owner"), true);
  assert.equal(canManageUser("owner", "admin"), true);
  assert.equal(canManageUser("owner", "stylist"), true);
});

test("admin cannot manage owners", () => {
  assert.equal(canManageUser("admin", "owner"), false);
  assert.equal(canManageUser("admin", "stylist"), true);
});
