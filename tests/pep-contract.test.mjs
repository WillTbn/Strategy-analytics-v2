import { test } from "node:test";
import assert from "node:assert/strict";
import { pepPayload, pepFromProfile } from "../src/services/registrationPep.js";
import { currentProfilePatch } from "../src/services/profileEdit.js";
test("structured PEP round trip and unrelated profile edit preserve declared data", () => {
  const draft = {
    pep: "Related",
    pepName: "QA",
    pepRelationship: "Familiar",
    pepRole: "Cargo QA",
    pepOrganization: "Orgao QA",
    pepPeriod: "stale",
  };
  const payload = pepPayload(draft);
  assert.equal(payload.politicalExposureRole, "Cargo QA");
  assert.equal(payload.politicalExposurePeriod, null);
  const profile = {
    personalDetails: {
      isPoliticallyExposed: false,
      isRelatedToPoliticallyExposedPerson: true,
      politicalExposure: {
        role: "Cargo QA",
        agency: "Orgao QA",
        personName: "QA",
        relationship: "Familiar",
      },
    },
  };
  assert.equal(pepFromProfile(profile.personalDetails).pepName, "QA");
  assert.equal(
    currentProfilePatch(profile).personalDetails
      .politicallyExposedPersonRelationship,
    "Familiar",
  );
  assert.equal(
    currentProfilePatch(profile).personalDetails.politicalExposureRole,
    "Cargo QA",
  );
});
test("changing PEP kind clears irrelevant structured fields", () => {
  const draft = {
    pep: "Holder",
    pepName: "stale",
    pepRelationship: "stale",
    pepRole: "Cargo",
    pepOrganization: "Orgao",
    pepPeriod: "2020-2024",
  };
  assert.equal(pepPayload(draft).politicallyExposedPersonName, null);
  assert.equal(pepPayload(draft).politicalExposurePeriod, "2020-2024");
  const no = pepPayload({ ...draft, pep: "No" });
  assert.equal(no.politicalExposureRole, null);
  assert.equal(no.politicalExposureDetails, null);
});
