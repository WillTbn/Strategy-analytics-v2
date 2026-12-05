import test from "node:test";
import assert from "node:assert/strict";
import {
  rememberRegistrationResidence,
  readRegistrationResidence,
  clearRegistrationResidence,
  registrationResidenceCountry,
} from "../src/services/registrationResidence.js";
const store = () => {
  const values = new Map();
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
    values,
  };
};
test("residence survives a fresh read only for the same account, with expiry and without credentials", () => {
  const s = store();
  assert.equal(rememberRegistrationResidence("qa@example.test", "br", s), true);
  assert.equal(readRegistrationResidence("QA@example.test", s), "br");
  assert.equal(readRegistrationResidence("other@example.test", s), null);
  const raw = [...s.values.values()][0];
  assert.deepEqual(Object.keys(JSON.parse(raw)).sort(), ["at", "residence"]);
  const key = [...s.values.keys()][0];
  s.setItem(
    key,
    JSON.stringify({ residence: "br", at: Date.now() - 86400001 }),
  );
  assert.equal(readRegistrationResidence("qa@example.test", s), null);
  clearRegistrationResidence("qa@example.test", s);
  assert.equal(s.values.size, 0);
});
test("recovery uses saved choice for authenticated owner, never birth country, default BR or another account", () => {
  const p = {
    preferences: {},
    contacts: [{ kind: "Email", isPrimary: true, value: "qa@example.test" }],
  };
  const countries = [
    { value: "br-id", isoCode: "BR" },
    { value: "jp-id", isoCode: "JP" },
  ];
  assert.equal(
    registrationResidenceCountry(
      p,
      countries,
      { accountEmail: "other@example.test", residence: "br" },
      () => null,
    ),
    null,
  );
  assert.equal(
    registrationResidenceCountry(p, countries, {}, () => "jp").value,
    "jp-id",
  );
  assert.equal(
    registrationResidenceCountry(p, countries, {}, () => null),
    null,
  );
  assert.equal(
    registrationResidenceCountry(
      { ...p, preferences: { countryId: "existing" } },
      countries,
      {},
      () => "br",
    ),
    null,
  );
  assert.equal(
    registrationResidenceCountry(p, countries, {}, () => "europe"),
    null,
  );
});
