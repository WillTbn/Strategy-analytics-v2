<template>
  <q-page class="WalletPage q-ma-lg">
    <div class="row q-gutter-x-md justify-around">
      <div :class="communicationsExpanded ? 'col-12 col-lg-9' : 'col-12'">
        <balancecurrent-layout
          :home="home.state"
          :wallets="wallets.state"
          :deposits="deposits.state"
          :profile="profile.state"
          :wallet-model="walletModel"
          @retry-home="reloadBalances"
          @retry-wallets="loadWallets"
        />
        <resume-contracts-layout :state="home.state" @retry="loadHome" />
        <communication-preview-layout
          v-if="!communicationsExpanded"
          :level="profileLevel"
          :level-error="profile.state.error"
          @left="dashboard.communication_left = true"
        />
        <home-loan-summary
          :model="loanModel"
          :level="profileLevel"
          :level-error="profile.state.error"
          :rows="loans.state.data"
          :loading="loans.state.loading"
          :error="loans.state.error"
          @retry="loadLoans"
        />
      </div>
      <div :class="communicationsExpanded ? 'col-12 col-lg' : 'hidden'">
        <communication-preview-left-layout
          v-if="communicationsExpanded"
          @fadeLeft="dashboard.communication_left = false"
        />
      </div>
    </div>
  </q-page>
</template>

<script setup>
import HomeLoanSummary from "src/system/components/wallet/HomeLoanSummary.vue";
import BalancecurrentLayout from "../layouts/wallet/BalancecurrentLayout.vue";
import ResumeContractsLayout from "../layouts/wallet/ResumeContractsLayout.vue";
import CommunicationPreviewLayout from "../layouts/communication/CommunicationPreviewLayout.vue";
import CommunicationPreviewLeftLayout from "../layouts/communication/CommunicationPreviewLeftLayout.vue";
import { storeToRefs } from "pinia";
import { useStoreLayout } from "src/stores/layoutStore";
import { useFinanceResource } from "src/composables/useFinanceResource";
import { financeGet, money } from "src/services/financeService";
import { confirmedProfileLevel } from "src/services/homeLevelAccess";
import { listClientLoans, homeLoanSummary } from "src/services/clientLoans";
import { projectClientWallets } from "src/services/portfolioProjection";
import { withConfirmedEmptyHome } from "src/services/homeWalletCards";
import { computed, onScopeDispose, watch } from "vue";
import { getClientProfileSummary } from "src/services/clientProfileService";
import { readHomeDepositHistory } from "src/services/homeDepositHistory";
import {
  captureClientSession,
  assertClientSessionCurrent,
} from "src/services/clientApi";
const storeLayout = useStoreLayout();
const { dashboard } = storeToRefs(storeLayout);
const home = useFinanceResource();
const wallets = useFinanceResource();
const deposits = useFinanceResource();
const profile = useFinanceResource();
const loans = useFinanceResource();
const profileLevel = computed(() =>
  confirmedProfileLevel(profile.state.data?.documentLevel),
);
const communicationsExpanded = computed(
  () =>
    profileLevel.value != null &&
    profileLevel.value >= 2 &&
    dashboard.communication_left,
);
const loanModel = computed(() =>
  homeLoanSummary(
    loans.state.error || loans.state.loading ? null : loans.state.data,
    money,
  ),
);
const walletModel = computed(() =>
  projectClientWallets(
    home.state.loading || home.state.error ? null : home.state.data,
    wallets.state.loading || wallets.state.error ? null : wallets.state.data,
    profile.state.data?.preferences?.primaryCurrencyCode || "BRL",
  ),
);
let active = true;
const loadHome = () => {
  const session = captureClientSession();
  const homeRead = home.load(async () => {
    const [snapshot, assets] = await Promise.allSettled([
      financeGet("client/home"),
      financeGet("client/profile/assets"),
    ]);
    assertClientSessionCurrent(session);
    if (!active) return null;
    if (snapshot.status === "rejected") throw snapshot.reason;
    const assetResult = assets.status === "fulfilled" ? assets.value : null;
    // A paginated empty result must also report no remaining records.
    const emptyAssets =
      assetResult?.pagination?.totalItems > 0 ? null : assetResult?.data;
    return withConfirmedEmptyHome(snapshot.value.data, emptyAssets);
  });
  return Promise.all([
    homeRead,
    profile.load(getClientProfileSummary),
    deposits.load(async () => {
      const snapshot = await homeRead;
      assertClientSessionCurrent(session);
      if (!active || !snapshot) return null;
      return readHomeDepositHistory({
        executionDatesNeeded: snapshot.chart?.status === "Available",
        list: (params) => financeGet("client/transactions", params),
        detail: async (id) =>
          (await financeGet("client/transactions/" + encodeURIComponent(id)))
            .data,
        assertCurrent: () => {
          assertClientSessionCurrent(session);
          if (!active) throw new Error("A consulta foi encerrada.");
        },
      });
    }),
  ]);
};
const loadWallets = () =>
  wallets.load(async () => (await financeGet("client/wallets")).data);
const reloadBalances = () => Promise.all([loadHome(), loadWallets()]);
reloadBalances();
const loadLoans = () => {
  const loanSession = captureClientSession();
  return loans.load(async () => {
    const rows = await listClientLoans(financeGet, () => active);
    assertClientSessionCurrent(loanSession);
    return active ? rows : null;
  });
};
watch(
  () => profile.state.data?.documentLevel,
  (level) => {
    if (Number(level) >= 3) loadLoans();
    else loans.reset();
  },
);
onScopeDispose(() => {
  active = false;
  [home, wallets, deposits, profile, loans].forEach((resource) =>
    resource.reset(),
  );
});
</script>

<style scoped lang="sass">
.WalletPage
  min-width: 0
  margin: 40px 48px
@media (max-width: 1023px)
  .WalletPage > .row
    max-width: 100%
@media (max-width: 599px)
  .WalletPage
    margin-top: 16px
    margin-left: 16px
    margin-right: 16px
  .WalletPage :deep(.tool)
    min-width: 0
  .WalletPage :deep(.text-roboto-32-700)
    overflow-wrap: anywhere
</style>
