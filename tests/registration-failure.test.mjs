import { test } from "node:test";
import assert from "node:assert/strict";
import { registrationFailure } from "../src/services/registrationFailure.js";
test("registration diagnostics retain technical IDs and discard secrets and free text", () => {
  const result = registrationFailure(
    {
      config: {
        url: "/api/v1/client/profile?email=private",
        data: { password: "secret" },
        headers: { Authorization: "secret" },
      },
      response: {
        status: 400,
        data: {
          requestId: "req-12345678",
          errors: [
            { code: "profile.invalid", message: "private" },
            { code: "private value" },
          ],
          phoneNumber: "private",
          correlationId: "cor-12345678",
        },
      },
    },
    4,
  );
  assert.equal(result.route, "/api/v1/client/profile");
  assert.equal(result.status, 400);
  assert.equal(result.requestId, "req-12345678");
  assert.deepEqual(result.codes, ["profile.invalid"]);
  assert.ok(!JSON.stringify(result).includes("private"));
  assert.ok(!JSON.stringify(result).includes("secret"));
  assert.equal(
    registrationFailure({ config: { url: "/unknown/private" } }, 4).route,
    undefined,
  );
});
