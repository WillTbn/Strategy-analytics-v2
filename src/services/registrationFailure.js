// Diagnostic allowlist: never include request bodies, headers, messages or user values.
const identifier = (value) =>
  typeof value === "string" && /^[a-zA-Z0-9:_-]{8,128}$/.test(value)
    ? value
    : undefined;
const routes = new Set([
  "/api/v1/auth/register",
  "/api/v1/client/profile",
  "/api/v1/client/profile/professional-profile",
  "/api/v1/client/profile/financial-profile",
  "/api/v1/client/profile/preferences",
  "/api/v1/client/profile/documents",
  "/api/v1/client/profile/provided-documents",
  "/api/v1/client/profile/trusted-contacts",
  "/api/v1/client/profile/trusted-contacts/declaration",
  "/api/v1/client/onboarding/submit",
]);
export function registrationFailure(error, step) {
  const data = error?.response?.data || {};
  const path = String(error?.config?.url || "").split("?")[0];
  return {
    step,
    route: routes.has(path) ? path : undefined,
    status: error?.response?.status || null,
    codes: (Array.isArray(data.errors) ? data.errors : [])
      .map((item) => item.code)
      .filter(
        (code) =>
          typeof code === "string" && /^[a-zA-Z0-9_.-]{1,100}$/.test(code),
      ),
    requestId: identifier(data.requestId),
    correlationId: identifier(
      data.correlationId || error?.response?.headers?.["x-correlation-id"],
    ),
    traceId: identifier(data.traceId),
  };
}
