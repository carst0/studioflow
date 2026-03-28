import test from "node:test";
import assert from "node:assert/strict";
import { ConflictError } from "./errors";

test("allows matching payment references for an appointment", async () => {
  process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/studioflow";
  const { assertAppointmentMatchesPaymentSelection } = await import("./tenant");

  assert.doesNotThrow(() => {
    assertAppointmentMatchesPaymentSelection(
      { clientId: "client-1", serviceId: "service-1" },
      "client-1",
      "service-1"
    );
  });
});

test("rejects mismatched payment references for an appointment", async () => {
  process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/studioflow";
  const { assertAppointmentMatchesPaymentSelection } = await import("./tenant");

  assert.throws(
    () =>
      assertAppointmentMatchesPaymentSelection(
        { clientId: "client-1", serviceId: "service-1" },
        "client-2",
        "service-1"
      ),
    (error: unknown) =>
      error instanceof ConflictError &&
      error.message === "Appointment does not match the selected client and service"
  );
});
