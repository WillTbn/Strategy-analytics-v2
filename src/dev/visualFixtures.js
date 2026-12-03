// Development-only fixtures. Unlisted calls/writes are rejected; optional SMS responses never contact a provider.
import { clientApi } from "src/services/clientApi";
export const profile = {
  displayName: "Cliente de Revisão Visual",
  birthDate: "1990-06-15",
  primaryEmail: "qa@example.invalid",
  mobilePhone: "•••• 1234",
  personalDetails: {
    gender: "Male",
    maritalStatus: "Married",
    nationality: "Brasileira",
    birthCity: "Cidade de exemplo",
    birthState: "SP",
    motherName: "Nome demonstrativo da mãe",
    fatherName: "Nome demonstrativo do pai",
  },
  residentialAddress: {
    postalCode: "00000-000",
    stateOrProvince: "SP",
    city: "Cidade de exemplo",
    line1: "Rua de exemplo, 100",
    neighborhood: "Centro",
    line2: "Apartamento 101",
  },
  identificationDocuments: {
    documents: [
      { documentCode: "CPF", numberMasked: "•••.•••.•••-00" },
      {
        documentCode: "RG",
        numberMasked: "••.•••.•••-0",
        issuer: "SSP",
        issuerState: "SP",
        issuedOn: "2010-01-01",
        status: "Approved",
      },
    ],
  },
  submission: { status: "Approved", profileEditingLocked: false },
};
export function installVisualAdapter({ phoneVerification = false } = {}) {
  const previous = clientApi.defaults.adapter;
  const data = {
    "/api/v1/client/profile/summary": profile,
    "/api/v1/client/profile": {
      birthDate: profile.birthDate,
      names: [
        {
          id: "fixture-name",
          kind: "Legal",
          displayName: profile.displayName,
          isPrimary: true,
        },
      ],
      personalDetails: profile.personalDetails,
      contacts: [
        {
          kind: "Email",
          value: "qa@example.invalid",
          isPrimary: true,
          status: "Active",
        },
        {
          kind: "MobilePhone",
          value: "+5511999990001",
          isPrimary: true,
          status: "Active",
        },
        {
          kind: "SecondaryPhone",
          value: "+5511999990002",
          isPrimary: false,
          status: "Active",
        },
      ],
    },
    "/api/v1/client/onboarding/status": {
      documentLevel: 2,
      submission: { status: "Approved", profileEditingLocked: false },
    },
    "/api/v1/client/profile/preferences": {
      languageCode: "pt-BR",
      countryIsoCode: "BR",
      primaryCurrencyCode: "BRL",
    },
    "/api/v1/preferences/catalog": {
      countries: [{ id: "br", isoCode: "BR", name: "Brasil" }],
      genders: [],
      maritalStatuses: [],
    },
    "/api/v1/client/profile/professional-profile": { occupation: "Empresário" },
    "/api/v1/client/profile/financial-profile": {
      currencyCode: "BRL",
      individualMonthlyIncome: 20000,
      householdMonthlyIncome: 31000,
      declaredNetWorth: 510000,
    },
    "/api/v1/client/profile/trusted-contacts": [
      {
        id: "qa-contact",
        name: "Contato demonstrativo",
        phoneNumber: "•••• 5678",
      },
    ],
    "/api/v1/client/profile/documents/progress": { sections: [] },
  };
  clientApi.defaults.adapter = async (config) => {
    if (
      phoneVerification &&
      config.method === "post" &&
      [
        "/api/v1/users/me/phone-verification/request",
        "/api/v1/users/me/phone-verification/confirm",
      ].includes(config.url)
    ) {
      const payload =
        typeof config.data === "string" ? JSON.parse(config.data) : config.data;
      const result = config.url.endsWith("/request")
        ? { accepted: true }
        : { succeeded: payload.code === "111111" };
      return {
        config,
        status: 200,
        statusText: "OK",
        headers: {},
        data: { success: true, data: result },
      };
    }
    if (config.method !== "get" || !Object.hasOwn(data, config.url))
      throw new Error("Cenário visual local: operação não configurada.");
    return {
      config,
      status: 200,
      statusText: "OK",
      headers: {},
      data: { success: true, data: data[config.url] },
    };
  };
  return () => {
    clientApi.defaults.adapter = previous;
  };
}
