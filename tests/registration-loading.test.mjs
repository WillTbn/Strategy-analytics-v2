import test from "node:test";
import assert from "node:assert/strict";
import { createRegistrationLoading } from "../src/services/registrationLoadingState.js";
function harness() {
  const calls = [];
  const begin = createRegistrationLoading(
    (message) => calls.push(message),
    () => calls.push(null),
  );
  return { begin, calls };
}
test("overlapping save, navigation and destination read keep loading until the last operation finishes", () => {
  const h = harness();
  const save = h.begin("Salvando", 1),
    navigation = h.begin("Navegando"),
    read = h.begin("Carregando");
  navigation();
  assert.equal(h.calls.at(-1), "Salvando");
  save();
  assert.equal(h.calls.at(-1), "Carregando");
  read();
  assert.equal(h.calls.at(-1), null);
});
test("late duplicate completion cannot hide a new operation", () => {
  const h = harness();
  const old = h.begin("Anterior");
  old();
  const current = h.begin("Atual");
  old();
  assert.equal(h.calls.at(-1), "Atual");
  current();
  assert.equal(h.calls.at(-1), null);
});
test("rejected work releases loading through finally", async () => {
  const h = harness();
  await assert.rejects(async () => {
    const finish = h.begin("Salvando");
    try {
      throw Error("API failed");
    } finally {
      finish();
    }
  });
  assert.equal(h.calls.at(-1), null);
});
