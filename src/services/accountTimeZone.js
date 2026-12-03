// Null means automatic: use the current device, never a persisted admin/device fallback.
export function accountTimeZone(
  preferred,
  device = Intl.DateTimeFormat().resolvedOptions().timeZone,
) {
  for (const zone of [preferred, device, "UTC"]) {
    if (!zone) continue;
    try {
      new Intl.DateTimeFormat("pt-BR", { timeZone: zone }).format();
      return zone;
    } catch {
      /* Invalid server/device zone must not break the header. */
    }
  }
  return "UTC";
}
