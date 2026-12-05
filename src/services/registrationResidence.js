const prefix = "SA_registration_residence:v1:";
const choices = new Set([
  "br",
  "us",
  "ca",
  "south-america",
  "jp",
  "cn",
  "europe",
  "africa",
  "au",
]);
const ownerKey = (email) =>
  typeof email === "string" && /^\S+@\S+\.\S+$/.test(email.trim())
    ? prefix + encodeURIComponent(email.trim().toLowerCase())
    : null;
export function rememberRegistrationResidence(email, residence, storage) {
  const key = ownerKey(email);
  if (!key || !choices.has(residence)) return false;
  try {
    (storage ?? window.sessionStorage).setItem(
      key,
      JSON.stringify({ residence, at: Date.now() }),
    );
    return true;
  } catch {
    return false;
  }
}
export function readRegistrationResidence(email, storage) {
  const key = ownerKey(email);
  if (!key) return null;
  try {
    const item = JSON.parse((storage ?? window.sessionStorage).getItem(key));
    return choices.has(item?.residence) &&
      Number.isFinite(item?.at) &&
      Date.now() >= item.at &&
      Date.now() - item.at < 86400000
      ? item.residence
      : null;
  } catch {
    return null;
  }
}
export function clearRegistrationResidence(email, storage) {
  const key = ownerKey(email);
  if (key)
    try {
      (storage ?? window.sessionStorage).removeItem(key);
    } catch {
      /* Storage may be unavailable. */
    }
}
export function registrationResidenceCountry(
  profile,
  countries,
  context,
  read = readRegistrationResidence,
) {
  if (profile.preferences?.countryId) return null;
  const email = profile.contacts?.find(
    (item) => item.kind === "Email" && item.isPrimary,
  )?.value;
  const sameOwner =
    email &&
    context.accountEmail?.trim().toLowerCase() === email.trim().toLowerCase();
  const residence = (sameOwner && context.residence) || read(email);
  const iso = { br: "BR", us: "US", ca: "CA", jp: "JP", cn: "CN", au: "AU" }[
    residence
  ];
  return iso ? countries?.find((item) => item.isoCode === iso) || null : null;
}
