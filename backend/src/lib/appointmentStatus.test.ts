import test from "node:test";
import assert from "node:assert/strict";
import { ConflictError } from "./errors";
import { assertValidAppointmentTransition } from "./appointmentStatus";

test("allows valid appointment transitions", () => {
  assert.doesNotThrow(() => {
    assertValidAppointmentTransition("pending", "confirmed");
    assertValidAppointmentTransition("confirmed", "completed");
    assertValidAppointmentTransition("in_progress", "completed");
  });
});

test("rejects invalid appointment transitions", () => {
  assert.throws(
    () => assertValidAppointmentTransition("completed", "confirmed"),
    (error: unknown) =>
      error instanceof ConflictError &&
      error.message === "Cannot change appointment status from completed to confirmed"
  );
});
