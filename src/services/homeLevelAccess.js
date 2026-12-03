export function confirmedProfileLevel(value) {
  return value != null &&
    value !== "" &&
    Number.isInteger(Number(value)) &&
    Number(value) >= 0
    ? Number(value)
    : null;
}
export function homeLevelState(
  value,
  requiredLevel,
  { loading = false, error = null, rows = null } = {},
) {
  const level = confirmedProfileLevel(value);
  if (level === null) return "unknown";
  if (level < requiredLevel) return "locked";
  if (loading || (requiredLevel === 3 && !error && !Array.isArray(rows)))
    return "loading";
  if (error) return "error";
  if (requiredLevel === 3 && Array.isArray(rows) && rows.length === 0)
    return "hidden";
  return "available";
}
export const unlockProfileTarget = (level, requiredLevel) => ({
  path: "/system/config/profile",
  query: {
    tab:
      requiredLevel === 3 && confirmedProfileLevel(level) === 2
        ? "patrimonio"
        : "documentation",
  },
});
