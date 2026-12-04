import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
async function harness() {
  const calls = [],
    context = vm.createContext({});
  const api = Object.fromEntries(
    ["post", "patch"].map((method) => [
      method,
      async (path, body) => {
        calls.push({ method, path, body });
        return { data: { data: { id: "saved" } } };
      },
    ]),
  );
  const bindings = {
    "./clientApi": {
      clientApi: api,
      captureClientSession: () => ({}),
      assertClientSessionCurrent() {},
    },
    "./clientBankCatalog": { readBankCatalog() {} },
    "./accountPreferenceEvents.js": { publishAccountPreferences() {} },
  };
  const mod = new vm.SourceTextModule(
    readFileSync(
      new URL("../src/services/clientProfileService.js", import.meta.url),
      "utf8",
    ),
    { context },
  );
  await mod.link((name) => {
    const value = bindings[name];
    return new vm.SyntheticModule(
      Object.keys(value),
      function () {
        for (const [key, item] of Object.entries(value))
          this.setExport(key, item);
      },
      { context },
    );
  });
  await mod.evaluate();
  return { service: mod.namespace, calls };
}
test("bank creation forwards chosen currency through the real service and strips holder fields", async () => {
  const { service, calls } = await harness();
  await service.createClientBankAccount({
    bankId: "bank",
    branch: "0001",
    accountNumber: "123",
    accountDigit: null,
    accountType: "Checking",
    currencyId: "usd",
    holderName: "private",
    holderDocument: "private",
  });
  assert.equal(calls[0].body.currencyId, "usd");
  assert.equal(calls[0].body.accountDigit, null);
  assert.equal(Object.hasOwn(calls[0].body, "holderName"), false);
  assert.equal(Object.hasOwn(calls[0].body, "holderDocument"), false);
});
test("bank edit preserves explicit currency clearing, and omitting currency never silently clears it", async () => {
  const { service, calls } = await harness();
  await service.updateClientBankAccount("bank-account", {
    currencyId: null,
    bankId: "bank",
  });
  assert.equal(calls[0].body.currencyId, null);
  await service.updateClientBankAccount("bank-account", { bankId: "bank" });
  assert.equal(Object.hasOwn(calls[1].body, "currencyId"), false);
  assert.equal(calls[1].method, "patch");
});
