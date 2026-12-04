import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { parse, compileScript } from "@vue/compiler-sfc";
import * as vue from "vue";
import {
  createEmailConfirmation,
  maskedConfirmationEmail,
} from "../src/services/emailConfirmation.js";
import { verificationCountdown } from "../src/services/phoneVerification.js";
async function harness() {
  let now = 0,
    tick;
  const disposed = [],
    events = [],
    calls = [];
  const transport = {
    confirmEmail: async (_email, code) => ({ succeeded: code === "EMAILQA" }),
    requestEmailConfirmation: async () => ({ accepted: true }),
    requestPhoneVerification: async () => {
      calls.push("send");
      return { accepted: true };
    },
    confirmPhoneVerification: async (_phone, code) => {
      calls.push("confirm");
      return { succeeded: code === "123456" };
    },
  };
  const props = {
    email: "qa@example.test",
    phoneNumber: "+5511987654321",
    activatePhone: async () => true,
    transport,
  };
  const { descriptor } = parse(
    readFileSync(
      new URL(
        "../src/system/components/registration/RegistrationEmailStep.vue",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const script = compileScript(descriptor, { id: "dual" });
  const context = vm.createContext({
    Date: class extends Date {
      static now() {
        return now;
      }
    },
    setInterval: (fn) => {
      tick = fn;
      return 1;
    },
    clearInterval() {},
    console,
  });
  const bindings = {
    vue: { ...vue, onBeforeUnmount: (fn) => disposed.push(fn) },
    "src/services/registrationLoading": {
      beginRegistrationLoading: () => () => {},
    },
    "src/Utils/ViewInput": { inputWhite: {} },
    "src/services/emailConfirmation": {
      createEmailConfirmation,
      maskedConfirmationEmail,
    },
    "src/services/phoneVerification": { verificationCountdown },
    "src/services/clientAccountService": transport,
  };
  const module = new vm.SourceTextModule(script.content, { context });
  await module.link((name) => {
    const value = bindings[name] || { default: {} };
    return new vm.SyntheticModule(
      Object.keys(value),
      function () {
        for (const [k, v] of Object.entries(value)) this.setExport(k, v);
      },
      { context },
    );
  });
  await module.evaluate();
  const scope = vue.effectScope();
  const h = scope.run(() =>
    module.namespace.default.setup(props, {
      expose() {},
      emit: (...args) => events.push(args),
    }),
  );
  return {
    h,
    events,
    calls,
    advance: (ms) => {
      now += ms;
      tick();
    },
    stop: () => {
      disposed.forEach((fn) => fn());
      scope.stop();
    },
  };
}
test("email confirmation cannot complete registration until SMS succeeds, invalid SMS preserves retry", async () => {
  const { h, events, calls, stop } = await harness();
  h.code.value = "EMAILQA";
  await h.confirm();
  assert.equal(h.smsSent.value, true);
  assert.equal(events.length, 0);
  assert.equal(h.countdown.value, 60);
  h.smsCode.value = "bad";
  await h.confirm();
  assert.ok(h.smsError.value);
  assert.equal(events.length, 0);
  h.smsCode.value = "123456";
  await h.confirm();
  assert.equal(h.smsConfirmed.value, true);
  assert.deepEqual(events, [["confirmed"]]);
  await h.confirm();
  assert.equal(calls.filter((c) => c === "confirm").length, 2);
  stop();
});
test("SMS resend enforces one minute, permits retry afterwards and cleans up without storing codes", async () => {
  const { h, calls, advance, stop } = await harness();
  h.code.value = "EMAILQA";
  await h.confirm();
  await h.resendCodes();
  assert.equal(calls.filter((c) => c === "send").length, 1);
  advance(59000);
  assert.equal(h.countdown.value, 1);
  await h.resendCodes();
  assert.equal(calls.filter((c) => c === "send").length, 1);
  advance(1000);
  await h.resendCodes();
  assert.equal(calls.filter((c) => c === "send").length, 2);
  assert.equal(h.countdown.value, 60);
  h.smsCode.value = "secret";
  stop();
  assert.equal(h.smsCode.value, "");
});
