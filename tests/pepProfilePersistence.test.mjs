import test from "node:test";
import assert from "node:assert/strict";
import {
  activeProfileContacts,
  secondaryProfilePhone,
} from "../src/services/profileContact.js";
import {
  basicProfileDraft,
  basicProfilePatch,
  currentProfilePatch,
} from "../src/services/profileEdit.js";
import { accountTimeZone } from "../src/services/accountTimeZone.js";
const profile = {
  birthDate: null,
  names: [{ id: "name", displayName: "QA", isPrimary: true }],
  contacts: [
    {
      id: "old",
      kind: "SecondaryPhone",
      value: "+12025550101",
      isPrimary: false,
      status: "Archived",
    },
    {
      id: "email",
      kind: "Email",
      value: "qa@example.com",
      isPrimary: true,
      status: "Active",
    },
  ],
  personalDetails: {
    motherName: "Original",
    isPoliticallyExposed: false,
    isRelatedToPoliticallyExposedPerson: true,
    politicalExposure: {
      role: "Role",
      agency: "Agency",
      personName: "Fictitious",
      relationship: "Family",
    },
  },
};
test("archived secondary phone stays absent in display, draft and all replacement payloads", () => {
  assert.equal(secondaryProfilePhone(profile), null);
  assert.equal(secondaryProfilePhone({contacts:null}), null);
  assert.equal(activeProfileContacts(profile.contacts).length, 1);
  assert.equal(basicProfileDraft(profile).secondaryPhone, "");
  assert.equal(currentProfilePatch(profile).contacts.length, 1);
  const patch = basicProfilePatch(profile, {
    ...basicProfileDraft(profile),
    motherName: "",
  });
  assert.equal(patch.contacts.length, 1);
  assert.equal(patch.personalDetails.motherName, "");
  assert.equal(
    patch.personalDetails.politicallyExposedPersonRelationship,
    "Family",
  );
});
test("active phone wins over historical rows and automatic clock follows device", () => {
  assert.equal(
    secondaryProfilePhone({
      contacts: [
        ...profile.contacts,
        { kind: "SecondaryPhone", value: "active", status: "Active" },
      ],
    }),
    "active",
  );
  assert.equal(accountTimeZone("UTC", "America/Sao_Paulo"), "UTC");
  assert.equal(accountTimeZone(null, "Europe/Lisbon"), "Europe/Lisbon");
  assert.equal(accountTimeZone("invalid", "invalid"), "UTC");
});
