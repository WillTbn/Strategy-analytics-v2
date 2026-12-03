export const pepChoices = [
  { value: "No", label: "Não" },
  { value: "Holder", label: "Sim, sou PEP" },
  { value: "Related", label: "Sim, sou familiar ou pessoa próxima de PEP" },
];
export function pepFields(kind) {
  if (!["Holder", "Related"].includes(kind)) return [];
  return [
    ...(kind === "Related"
      ? [
          {
            key: "pepName",
            label: "Nome da pessoa",
            placeholder: "Nome completo",
          },
          {
            key: "pepRelationship",
            label: "Relação com ela",
            placeholder: "Ex.: cônjuge, pai, sócio",
          },
        ]
      : []),
    {
      key: "pepRole",
      label:
        kind === "Related" ? "Cargo ou função da pessoa" : "Cargo ou função",
      placeholder: "Ex.: Vereador",
    },
    {
      key: "pepOrganization",
      label: "Órgão",
      placeholder: "Ex.: Câmara Municipal",
    },
    ...(kind === "Holder"
      ? [
          {
            key: "pepPeriod",
            label: "Período",
            placeholder: "Ex.: 2021 a 2024",
          },
        ]
      : []),
  ];
}
export function pepErrors(draft) {
  if (!pepChoices.some((choice) => choice.value === draft.pep))
    return { pep: "Informe se você é pessoa exposta politicamente." };
  return Object.fromEntries(
    pepFields(draft.pep)
      .filter(({ key }) => !String(draft[key] || "").trim())
      .map(({ key, label }) => [key, `Informe: ${label.toLowerCase()}.`]),
  );
}
export function pepDetails(draft) {
  return pepFields(draft.pep)
    .map(({ key, label }) => `${label}: ${String(draft[key] || "").trim()}`)
    .join("\n");
}
const structuredFields = {
  pepRole: ["politicalExposureRole", "role"],
  pepOrganization: ["politicalExposureAgency", "agency"],
  pepPeriod: ["politicalExposurePeriod", "period"],
  pepName: ["politicallyExposedPersonName", "personName"],
  pepRelationship: ["politicallyExposedPersonRelationship", "relationship"],
};
export function pepPayload(draft) {
  const active = new Set(pepFields(draft.pep).map(({ key }) => key));
  return {
    isPoliticallyExposed: draft.pep === "Holder",
    isRelatedToPoliticallyExposedPerson: draft.pep === "Related",
    politicalExposureDetails: pepDetails(draft) || null,
    ...Object.fromEntries(
      Object.entries(structuredFields).map(([key, [request]]) => [
        request,
        active.has(key) ? String(draft[key] || "").trim() || null : null,
      ]),
    ),
  };
}
export function preservedPepFields(details) {
  const draft = pepFromProfile(details);
  const payload = pepPayload(draft);
  return Object.fromEntries(
    Object.values(structuredFields).map(([request]) => [
      request,
      payload[request],
    ]),
  );
}
export function pepFromProfile(details = {}) {
  details ||= {};
  const pep =
    details.isPoliticallyExposed === true
      ? "Holder"
      : details.isRelatedToPoliticallyExposedPerson === true
        ? "Related"
        : details.isPoliticallyExposed === false &&
            details.isRelatedToPoliticallyExposedPerson === false
          ? "No"
          : null;
  const result = { pep };
  for (const field of pepFields(pep)) {
    result[field.key] =
      details.politicalExposure?.[structuredFields[field.key][1]] ??
      details[structuredFields[field.key][0]] ??
      ((details.politicalExposureDetails || "")
        .split("\n")
        .find(
          (line) =>
            line.startsWith(field.label + ": ") ||
            (field.key === "pepRole" && line.startsWith("Cargo ou função: ")),
        )
        ?.split(": ")
        .slice(1)
        .join(": ") ||
        "");
  }
  return result;
}
