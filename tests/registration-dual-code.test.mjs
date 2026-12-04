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
    confirmEmail: async (_email, code, phoneCode) => {
      calls.push(["confirm", code, phoneCode]);
      if (phoneCode !== "123456")
        throw {
          response: {
            status: 400,
            data: { errors: [{ code: "phone_verification_invalid" }] },
          },
        };
      return { succeeded: code === "EMAILQA" };
    },
    requestEmailConfirmation: async () => {
      calls.push(["resend"]);
      return { accepted: true };
    },
  };
  const props = {
    email: "qa@example.test",
    phoneNumber: "+5511987654321",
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
      createEmailConfirmation: (options) =>
        createEmailConfirmation({
          ...options,
          clock: {
            now: () => now,
            setInterval: (fn) => {
              tick = fn;
              return 1;
            },
            clearInterval() {},
          },
        }),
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
test("registration sends both codes in one anonymous confirmation; invalid SMS preserves correction", async () => {
  const { h, events, calls, stop } = await harness();
  h.code.value = "EMAILQA";
  await h.confirm();
  assert.equal(calls.length, 0);
  assert.ok(h.phoneCodeError.value);
  h.phoneCode.value = "bad";
  await h.confirm();
  assert.ok(h.phoneCodeError.value);
  assert.equal(events.length, 0);
  h.phoneCode.value = "123456";
  await h.confirm();
  assert.equal(h.confirmed.value, true);
  assert.deepEqual(events, [["confirmed"]]);
  assert.deepEqual(calls.at(-1), ["confirm", "EMAILQA", "123456"]);
  await h.confirm();
  assert.equal(calls.length, 2);
  stop();
});
test("resend requests both codes once per minute and clears secret codes on exit", async () => {
  const { h, calls, advance, stop } = await harness();
  await h.resendCodes();
  assert.equal(calls.length, 0);
  advance(59000);
  assert.equal(h.countdown.value, 1);
  await h.resendCodes();
  assert.equal(calls.length, 0);
  advance(1000);
  await h.resendCodes();
  assert.deepEqual(calls, [["resend"]]);
  assert.equal(h.countdown.value, 60);
  h.phoneCode.value = "secret";
  stop();
  assert.equal(h.phoneCode.value, "");
});
