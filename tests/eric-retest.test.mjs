import { test } from "node:test";
import assert from "node:assert/strict";
import {
  withConfirmedEmptyHome,
  homeWalletCardAmounts,
} from "../src/services/homeWalletCards.js";
import {
  pepErrors,
  pepDetails,
  pepFromProfile,
} from "../src/services/registrationPep.js";
import {
  newRegistrationDocuments,
  copyRegistrationDocuments,
} from "../src/services/registrationDocuments.js";
const metric = (value) => ({ status: "Available", value });
const home = () => ({
  access: { financialStatus: "Available" },
  contracts: { status: "Available", totalItems: 0 },
  wallets: {
    status: "Available",
    currencyIsoCode: "BRL",
    deposit: metric(0),
    strategy: metric(0),
    patrimony: { status: "NotAvailable" },
    total: { status: "NotAvailable" },
  },
});
test("zero home requires confirmed empty assets and cannot erase existing patrimony or unavailable balances", () => {
  const snapshot = home();
  assert.equal(
    homeWalletCardAmounts(withConfirmedEmptyHome(snapshot, [])).total[0].value,
    0,
  );
  for (const assets of [null, undefined, [{ declaredValue: 850000 }]])
    assert.equal(withConfirmedEmptyHome(snapshot, assets), snapshot);
  const funded = home();
  funded.wallets.patrimony = metric(850000);
  assert.equal(withConfirmedEmptyHome(funded, []), funded);
  const unavailable = home();
  unavailable.wallets.strategy.status = "NotAvailable";
  assert.equal(withConfirmedEmptyHome(unavailable, []), unavailable);
  assert.equal(snapshot.wallets.total.status, "NotAvailable");
});
test("PEP requires an explicit answer and all fields for the selected relationship", () => {
  assert.ok(pepErrors({}).pep);
  assert.deepEqual(pepFromProfile(null), { pep: null });
  assert.deepEqual(pepErrors({ pep: "No" }), {});
  const draft = {
    pep: "Related",
    pepName: "Pessoa de teste",
    pepRelationship: "Familiar",
    pepRole: "Função de teste",
    pepOrganization: "Órgão de teste",
  };
  assert.deepEqual(pepErrors(draft), {});
  const restored = pepFromProfile({
    isPoliticallyExposed: false,
    isRelatedToPoliticallyExposedPerson: true,
    politicalExposureDetails: pepDetails(draft),
  });
  assert.deepEqual(restored, draft);
  assert.ok(pepErrors({ ...draft, pepOrganization: "" }).pepOrganization);
});
test("document upload mode defaults to both sides and survives draft copies", () => {
  const draft = newRegistrationDocuments("br");
  assert.equal(draft.uploadMode, "FrontBack");
  draft.uploadMode = "SingleFile";
  assert.equal(copyRegistrationDocuments(draft).uploadMode, "SingleFile");
});
