import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { parse, compileScript } from "@vue/compiler-sfc";
import * as vue from "vue";
import { rememberRegistrationResidence } from "../src/services/registrationResidence.js";
import * as steps from "../src/services/registrationSteps.js";
import { registrationAccountDraft } from "../src/services/registrationAccountState.js";

async function harness(reset = true) {
  if (reset)
    Object.assign(registrationAccountDraft, steps.newRegistrationAccount());
  const disposed = [];
  const source = readFileSync(
    "src/system/components/registration/RegistrationAccountStep.vue",
    "utf8",
  );
  const { descriptor } = parse(source);
  const script = compileScript(descriptor, { id: "account-correction" });
  const context = vm.createContext({ console });
  const module = new vm.SourceTextModule(script.content, { context });
  await module.link((name) => {
    const values =
      name === "vue"
        ? {
            ...vue,
            onBeforeUnmount(fn) {
              disposed.push(fn);
            },
          }
        : name === "src/services/registrationResidence"
          ? { rememberRegistrationResidence }
          : name === "src/services/registrationAccountState"
            ? { registrationAccountDraft }
            : name === "src/services/registrationSteps"
              ? steps
              : name === "src/Utils/ViewInput"
                ? { inputWhite: {} }
                : { default: {} };
    return new vm.SyntheticModule(
      Object.keys(values),
      function () {
        for (const [k, v] of Object.entries(values)) this.setExport(k, v);
      },
      { context },
    );
  });
  await module.evaluate();
  const scope = vue.effectScope();
  const events = [];
  const h = scope.run(() =>
    module.namespace.default.setup(
      { busy: false, emailConfirmed: false },
      { expose() {}, emit: (...args) => events.push(args) },
    ),
  );
  return {
    h,
    events,
    stop: () => {
      disposed.forEach((fn) => fn());
      scope.stop();
    },
  };
}
test("correcting an invalid international phone removes stale error without another submit or flagging untouched fields", async () => {
  const { h, events, stop } = await harness();
  h.form.phoneNumber = "11987654321";
  await vue.nextTick();
  assert.equal(Object.keys(h.errors.value).length, 0);
  await h.submit();
  assert.ok(h.errors.value.phoneNumber);
  assert.ok(h.errors.value.email);
  h.form.phoneNumber = "+55 (11) 98765-4321";
  await vue.nextTick();
  assert.equal(h.errors.value.phoneNumber, undefined);
  assert.ok(h.errors.value.email);
  assert.equal(events.length, 0);
  h.form.phoneNumber = "invalid";
  await vue.nextTick();
  await h.submit();
  assert.ok(h.errors.value.phoneNumber);
  stop();
});
test("national phone requires explicit country code while the valid international format stays accepted for every residence choice", () => {
  for (const residence of steps.residenceChoices.map((x) => x.key)) {
    assert.equal(
      steps.validateRegistrationAccount({
        phoneNumber: "+55 (12) 98157-8736",
        residence,
      }).phoneNumber,
      undefined,
    );
  }
  assert.ok(
    steps.validateRegistrationAccount({ phoneNumber: "12981578736" })
      .phoneNumber,
  );
});

test("back navigation restores non-secret account fields while credentials are cleared", async () => {
  const first = await harness();
  Object.assign(first.h.form, {
    name: "Teste Cadastro",
    email: "qa@example.test",
    phoneNumber: "+5511987654321",
    residence: "br",
    referralCode: "QA",
    accepted: true,
    password: "test-secret",
    confirmation: "test-secret",
  });
  first.stop();
  const second = await harness(false);
  assert.equal(second.h.form.name, "Teste Cadastro");
  assert.equal(second.h.form.email, "qa@example.test");
  assert.equal(second.h.form.phoneNumber, "+5511987654321");
  assert.equal(second.h.form.residence, "br");
  assert.equal(second.h.form.referralCode, "QA");
  assert.equal(second.h.form.accepted, true);
  assert.equal(second.h.form.password, "");
  assert.equal(second.h.form.confirmation, "");
  second.stop();
});
