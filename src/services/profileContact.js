export const activeProfileContacts = (rows = []) =>
  (rows || []).filter(
    (row) => (!row.status || row.status === "Active") && !row.archivedAtUtc,
  );
export const secondaryProfilePhone = (profile) => {
  const rows = activeProfileContacts(profile?.contacts).filter((c) =>
    ["SecondaryPhone", "Phone"].includes(c.kind),
  );
  return (rows.find((c) => c.isPrimary) || rows[0])?.value || null;
};
