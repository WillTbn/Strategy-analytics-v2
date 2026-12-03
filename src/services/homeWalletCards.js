// Home amounts are already converted and consolidated by the backend.
// Keep this separate from native-currency balances used by movement forms.
const numeric = (value) =>
  (typeof value === "number" || typeof value === "string") &&
  String(value).trim() !== "" &&
  Number.isFinite(Number(value))
    ? Number(value)
    : null;
export function homeWalletCardAmounts(home) {
  const section = home?.wallets;
  const result = { deposit: [], strategy: [], assets: [], total: [] };
  if (
    home?.access?.financialStatus !== "Available" ||
    section?.status !== "Available" ||
    typeof section.currencyIsoCode !== "string" ||
    !/^[A-Z]{3}$/.test(section.currencyIsoCode)
  )
    return result;
  for (const [card, field] of Object.entries({
    deposit: "deposit",
    strategy: "strategy",
    assets: "patrimony",
    total: "total",
  })) {
    const metric = section[field];
    result[card] = [
      {
        currency: section.currencyIsoCode,
        value: metric?.status === "Available" ? numeric(metric.value) : null,
      },
    ];
  }
  return result;
}

// Only an explicitly empty asset listing can establish zero patrimony when
// the home projection omits it. An unavailable request is never a zero.
export function withConfirmedEmptyHome(home, assets) {
  const wallets = home?.wallets;
  if (
    home?.access?.financialStatus !== "Available" ||
    wallets?.status !== "Available" ||
    !Array.isArray(assets) ||
    assets.length !== 0 ||
    home?.contracts?.status !== "Available" ||
    Number(home.contracts.totalItems) !== 0 ||
    ![wallets.deposit, wallets.strategy].every(
      (metric) => metric?.status === "Available" && numeric(metric.value) === 0,
    ) ||
    [wallets.patrimony, wallets.total].some(
      (metric) => metric?.status === "Available" && numeric(metric.value) !== 0,
    )
  )
    return home;
  return {
    ...home,
    wallets: {
      ...wallets,
      patrimony: { status: "Available", value: 0 },
      total: { status: "Available", value: 0 },
    },
  };
}
