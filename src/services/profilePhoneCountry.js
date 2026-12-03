import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js/min";
import { countryName } from "./countryNames.js";
import { normalizePhoneNumber } from "./phoneVerification.js";
const countries = new Set(getCountries());
export const phoneFlag = (iso) =>
  /^[A-Z]{2}$/.test(iso || "")
    ? String.fromCodePoint(...[...iso].map((c) => 127397 + c.charCodeAt(0)))
    : "";
export const phoneCallingCode = (iso) =>
  countries.has(iso) ? "+" + getCountryCallingCode(iso) : "";
export function phoneCountryOptions(catalog = [], locale = "pt-BR") {
  return getCountries()
    .map((iso) => {
      const entry = catalog.find((c) => c.isoCode === iso);
      const label = entry?.name || countryName({ isoCode: iso }, locale);
      return { iso, label, code: phoneCallingCode(iso), flag: phoneFlag(iso) };
    })
    .sort((a, b) => a.label.localeCompare(b.label, locale));
}
const searchText = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
export const searchPhoneCountries = (options, query) =>
  options.filter((c) =>
    searchText(c.label + " " + c.iso + " " + c.code).includes(
      searchText(query),
    ),
  );
export function splitProfilePhone(value, residence) {
  const number = normalizePhoneNumber(value);
  const parsed = number.startsWith("+")
    ? parsePhoneNumberFromString(number)
    : null;
  const match = [...countries]
    .filter((iso) => number.startsWith(phoneCallingCode(iso)))
    .sort((a, b) => phoneCallingCode(b).length - phoneCallingCode(a).length);
  const country =
    countries.has(residence) &&
    (!number || number.startsWith(phoneCallingCode(residence)))
      ? residence
      : parsed?.country ||
        match[0] ||
        (countries.has(residence) ? residence : null);
  return {
    country,
    national: number
      ? parsed?.nationalNumber || number.slice(phoneCallingCode(country).length)
      : "",
  };
}
export const profilePhoneValue = (country, national) => {
  const value = normalizePhoneNumber(national);
  return value ? phoneCallingCode(country) + value : "";
};
