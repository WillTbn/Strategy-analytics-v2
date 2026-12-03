import {
  newRegistrationDocuments,
  documentVariants,
} from "../src/services/registrationDocuments.js";
import {
  hydrateRegistrationAddressDraft,
  addressRegistrationPatch,
  registrationResidentialAddress,
} from "../src/services/registrationIntegration.js";
import {
  verificationCountdown,
  validateProfilePhoneChanges,
} from "../src/services/phoneVerification.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  homeLevelState,
  unlockProfileTarget,
} from "../src/services/homeLevelAccess.js";
import {
  phoneCountryOptions,
  searchPhoneCountries,
  splitProfilePhone,
  profilePhoneValue,
} from "../src/services/profilePhoneCountry.js";
import {
  pepFields,
  pepFromProfile,
  pepPayload,
} from "../src/services/registrationPep.js";
test("Home never treats a missing level or failed list as an empty allowed area", () => {
  for (const level of [null, undefined, "", NaN])
    assert.equal(homeLevelState(level, 3, { rows: [] }), "unknown");
  for (const level of [0, 1, 2])
    assert.equal(homeLevelState(level, 3, { rows: [] }), "locked");
  assert.equal(homeLevelState(3, 3, { rows: [] }), "hidden");
  assert.equal(homeLevelState(3, 3, { rows: null }), "loading");
  assert.equal(homeLevelState(3, 3, { error: "failure", rows: null }), "error");
  assert.equal(homeLevelState(3, 3, { rows: [{}] }), "available");
  for (const level of [0, 1])
    assert.equal(homeLevelState(level, 2, { rows: [] }), "locked");
  for (const level of [2, 3])
    assert.equal(homeLevelState(level, 2, { rows: [] }), "available");
  for (const level of [0, 1])
    assert.equal(unlockProfileTarget(level, 3).query.tab, "documentation");
  assert.equal(unlockProfileTarget(2, 3).query.tab, "patrimonio");
  assert.equal(unlockProfileTarget(2, 2).query.tab, "documentation");
});
test("phone countries cover international calling codes; search accepts localized names, accents and codes", () => {
  const list = phoneCountryOptions([], "pt-BR");
  assert.ok(list.length > 200);
  for (const [iso, code] of [
    ["BR", "+55"],
    ["US", "+1"],
    ["CA", "+1"],
    ["JP", "+81"],
    ["CN", "+86"],
    ["AU", "+61"],
    ["PT", "+351"],
  ])
    assert.equal(list.find((x) => x.iso === iso).code, code);
  assert.ok(searchPhoneCountries(list, "africa").some((x) => x.iso === "ZA"));
  assert.ok(searchPhoneCountries(list, "+55").some((x) => x.iso === "BR"));
  assert.ok(searchPhoneCountries(list, "canada").some((x) => x.iso === "CA"));
});
test("country and national number stay separate, do not duplicate calling codes and allow clearing optional phone", () => {
  assert.deepEqual(splitProfilePhone("", "AU"), {
    country: "AU",
    national: "",
  });
  assert.deepEqual(splitProfilePhone("+55 (11) 99999-9999", "BR"), {
    country: "BR",
    national: "11999999999",
  });
  assert.equal(profilePhoneValue("BR", "(11) 99999-9999"), "+5511999999999");
  assert.equal(profilePhoneValue("AU", "412 345 678"), "+61412345678");
  assert.equal(profilePhoneValue("BR", ""), "");
  assert.equal(splitProfilePhone("+12025550101", "CA").country, "CA");
  assert.equal(splitProfilePhone("+5511999999999", "CA").country, "BR");
});
test("PEP fields have approved placeholders and family label while old details still resume", () => {
  assert.equal(pepFields("No").length, 0);
  assert.deepEqual(
    pepFields("Holder").map((x) => x.placeholder),
    ["Ex.: Vereador", "Ex.: Câmara Municipal", "Ex.: 2021 a 2024"],
  );
  assert.equal(pepFields("Related")[2].label, "Cargo ou função da pessoa");
  assert.deepEqual(
    pepFields("Related").map((x) => x.placeholder),
    [
      "Nome completo",
      "Ex.: cônjuge, pai, sócio",
      "Ex.: Vereador",
      "Ex.: Câmara Municipal",
    ],
  );
  const old = {
    isPoliticallyExposed: false,
    isRelatedToPoliticallyExposedPerson: true,
    politicalExposureDetails:
      "Nome da pessoa: QA\nRelação com ela: Familiar\nCargo ou função: Vereador\nÓrgão: Câmara",
  };
  assert.equal(pepFromProfile(old).pepRole, "Vereador");
  assert.equal(
    pepPayload(pepFromProfile(old)).politicalExposureRole,
    "Vereador",
  );
});

test("verification timer represents one minute and never displays sixty-one seconds", () => {
  assert.equal(verificationCountdown(60), "1:00");
  assert.equal(verificationCountdown(61), "1:00");
  assert.equal(verificationCountdown(59), "0:59");
  assert.equal(verificationCountdown(0), "0:00");
});

test("step5 hydrates a pre-created draft and reuses a unique active residential address even without primary flag", () => {
  const profile = {
    contacts: [],
    addresses: [
      {
        id: "existing",
        kind: "Residential",
        status: "Active",
        isPrimary: false,
        line1: "Rua Ficticia QA, 123",
        city: "Cidade QA",
        postalCode: "01001000",
        countryId: "br",
      },
    ],
  };
  const draft = newRegistrationDocuments("br");
  hydrateRegistrationAddressDraft(draft, profile, "br");
  assert.equal(draft.values.street, "Rua Ficticia QA");
  assert.equal(draft.values.number, "123");
  assert.equal(draft.values.postalCode, "01001000");
  const patch = addressRegistrationPatch(profile, draft, "br", "br");
  assert.equal(patch.addresses.length, 1);
  assert.equal(patch.addresses[0].id, "existing");
  assert.equal(
    registrationResidentialAddress([
      { kind: "Residential", status: "Archived", isPrimary: true },
      profile.addresses[0],
    ]).id,
    "existing",
  );
  assert.throws(
    () =>
      registrationResidentialAddress([
        ...profile.addresses,
        { ...profile.addresses[0], id: "ambiguous" },
      ]),
    /identificar/,
  );
  for (const variant of Object.keys(documentVariants)) {
    const other = newRegistrationDocuments(variant);
    hydrateRegistrationAddressDraft(other, profile, variant);
    assert.equal(other.values.postalCode, "01001000");
    assert.ok(other.values.street);
  }
});

test("profile saves require confirmation for changed country/number, retain primary phone and allow optional secondary removal", () => {
  const baseline = {
    phone: "+5511999990001",
    secondaryPhone: "+5511999990002",
  };
  assert.doesNotThrow(() =>
    validateProfilePhoneChanges({ ...baseline, secondaryPhone: "" }, baseline, {
      phone: "",
      secondaryPhone: "",
    }),
  );
  assert.throws(
    () =>
      validateProfilePhoneChanges({ ...baseline, phone: "" }, baseline, {
        phone: "",
        secondaryPhone: "",
      }),
    /novo celular/,
  );
  assert.throws(
    () =>
      validateProfilePhoneChanges(
        baseline,
        baseline,
        { phone: "", secondaryPhone: "" },
        { phone: true },
      ),
    /por código/,
  );
  const next = { ...baseline, phone: "+12025550101" };
  assert.throws(
    () => validateProfilePhoneChanges(next, baseline, { phone: "" }),
    /por código/,
  );
  assert.doesNotThrow(() =>
    validateProfilePhoneChanges(next, baseline, { phone: next.phone }),
  );
});
