import { publishAccountPreferences } from "./accountPreferenceEvents.js";
import {
  clientApi,
  captureClientSession,
  assertClientSessionCurrent,
} from "./clientApi";
import { readBankCatalog } from "./clientBankCatalog";

const unwrap = (response) =>
  response.data && Object.hasOwn(response.data, "data")
    ? response.data.data
    : response.data;

export async function getClientProfileSummary() {
  return unwrap(await clientApi.get("/api/v1/client/profile/summary"));
}
export async function getClientProfile() {
  return unwrap(await clientApi.get("/api/v1/client/profile"));
}
export async function updateClientProfile(profile) {
  return unwrap(await clientApi.patch("/api/v1/client/profile", profile));
}
export async function getClientPreferences() {
  const session = captureClientSession();
  const value = unwrap(
    await clientApi.get("/api/v1/client/profile/preferences"),
  );
  assertClientSessionCurrent(session);
  publishAccountPreferences(value);
  return value;
}
export async function updateClientPreferences(preferences) {
  const session = captureClientSession();
  const value = unwrap(
    await clientApi.patch("/api/v1/client/profile/preferences", preferences),
  );
  assertClientSessionCurrent(session);
  if (value && Object.hasOwn(value, "timeZoneId"))
    publishAccountPreferences(value);
  return value;
}
export async function getPreferenceCatalog() {
  return unwrap(await clientApi.get("/api/v1/preferences/catalog"));
}
export async function getClientProfessionalProfile() {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/professional-profile"),
  );
}
export async function updateClientProfessionalProfile(profile) {
  return unwrap(
    await clientApi.put("/api/v1/client/profile/professional-profile", profile),
  );
}
export async function getClientFinancialProfile() {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/financial-profile"),
  );
}
export async function updateClientFinancialProfile(profile) {
  const payload = { ...profile };
  delete payload.effectiveTo;
  return unwrap(
    await clientApi.put("/api/v1/client/profile/financial-profile", payload),
  );
}
export async function getClientTrustedContactDeclaration() {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/trusted-contacts/declaration"),
  );
}
export async function getClientTrustedContacts() {
  return unwrap(await clientApi.get("/api/v1/client/profile/trusted-contacts"));
}
export async function createClientTrustedContact(contact) {
  return unwrap(
    await clientApi.post("/api/v1/client/profile/trusted-contacts", contact),
  );
}
export async function updateClientTrustedContact(contactId, contact) {
  return unwrap(
    await clientApi.put(
      `/api/v1/client/profile/trusted-contacts/${contactId}`,
      contact,
    ),
  );
}
export async function deleteClientTrustedContact(contactId) {
  return unwrap(
    await clientApi.delete(
      `/api/v1/client/profile/trusted-contacts/${contactId}`,
    ),
  );
}
export async function listClientBanks(params = {}) {
  return unwrap(await clientApi.get("/api/v1/client/banks", { params }));
}
export async function listAllClientBanks() {
  const session = captureClientSession();
  return readBankCatalog(
    async (params) =>
      (await clientApi.get("/api/v1/client/banks", { params })).data,
    () => assertClientSessionCurrent(session),
  );
}
export async function listClientBankAccounts(params = {}) {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/bank-accounts", { params }),
  );
}
export async function getClientBankAccount(accountId) {
  return unwrap(
    await clientApi.get(`/api/v1/client/profile/bank-accounts/${accountId}`),
  );
}
export const clientBankAccountPayload = (account) =>
  Object.fromEntries(
    [
      "bankId",
      "branch",
      "accountNumber",
      "accountDigit",
      "accountType",
      "pixKey",
      "pixKeyType",
      "isPrimary",
      ...(Object.hasOwn(account, "currencyId") ? ["currencyId"] : []),
    ].map((key) => [key, account[key] ?? (key === "isPrimary" ? false : null)]),
  );
export async function createClientBankAccount(account) {
  return unwrap(
    await clientApi.post(
      "/api/v1/client/profile/bank-accounts",
      clientBankAccountPayload(account),
    ),
  );
}
export async function updateClientBankAccount(accountId, account) {
  return unwrap(
    await clientApi.patch(
      `/api/v1/client/profile/bank-accounts/${accountId}`,
      clientBankAccountPayload(account),
    ),
  );
}
export async function setPrimaryClientBankAccount(accountId) {
  return unwrap(
    await clientApi.post(
      `/api/v1/client/profile/bank-accounts/${accountId}/primary`,
    ),
  );
}
export async function archiveClientBankAccount(accountId) {
  return unwrap(
    await clientApi.post(
      `/api/v1/client/profile/bank-accounts/${accountId}/archive`,
    ),
  );
}
export async function getClientDocumentOverview() {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/documents/overview"),
  );
}
export async function getClientDocumentProgress() {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/documents/progress"),
  );
}
export async function listClientDocuments(params = {}) {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/documents", { params }),
  );
}
export async function listClientDocumentTypes(params = {}) {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/document-types", { params }),
  );
}
export async function getClientDocumentDataDefinition(
  documentTypeId,
  countryId,
) {
  return unwrap(
    await clientApi.get(
      `/api/v1/client/profile/document-types/${documentTypeId}/countries/${countryId}/data-definition`,
    ),
  );
}
export async function uploadClientDocument(formData) {
  return unwrap(
    await clientApi.post("/api/v1/client/profile/documents", formData),
  );
}
export async function replaceClientDocument(documentId, formData) {
  return unwrap(
    await clientApi.post(
      `/api/v1/client/profile/documents/${documentId}/replace`,
      formData,
    ),
  );
}
export async function downloadClientDocument(documentId) {
  return clientApi.get(
    `/api/v1/client/profile/documents/${documentId}/download`,
    { responseType: "blob" },
  );
}
export async function getClientDocumentTemporaryUrl(
  documentId,
  expiresInMinutes = 15,
) {
  return unwrap(
    await clientApi.get(
      `/api/v1/client/profile/documents/${documentId}/temporary-url`,
      { params: { expiresInMinutes } },
    ),
  );
}
export async function getClientTimeline(params = {}) {
  return unwrap(
    await clientApi.get("/api/v1/client/profile/timeline", { params }),
  );
}
