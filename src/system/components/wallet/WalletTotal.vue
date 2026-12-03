<template>
  <div class="wallet-total col-md-auto col-xs-12" :aria-busy="loading">
    <p class="wallet-total-title">
      Carteira Total<q-icon
        name="info_outline"
        size="20px"
        class="q-ml-sm"
        tabindex="0"
        aria-label="Sobre a Carteira Total"
        ><q-tooltip
          >Depósito + Strategy + Patrimônio, convertidos para a moeda principal
          da sua conta pela cotação do dia.</q-tooltip
        ></q-icon
      >
    </p>
    <div
      class="text-h3 text-weight-bolder"
      style="line-height: 2rem; margin-top: 1.5rem"
    >
      {{
        loading
          ? "…"
          : dashboard.view_wallet_value
            ? "••••"
            : amountLabel(amounts[0])
      }}
      <q-btn
        flat
        :aria-label="
          dashboard.view_wallet_value ? 'Mostrar valores' : 'Ocultar valores'
        "
        @click="viewValues"
      >
        <IconEye v-if="dashboard.view_wallet_value" /><IconEyeOff v-else />
      </q-btn>
      <br />
      <b v-if="empty && !loading && !error" class="text-h6 text-weight-light">{{
        dashboard.view_wallet_value ? "••••" : "(USD 0.00)"
      }}</b>
      <b
        v-for="amount in empty
          ? []
          : amounts.slice(1).filter((item) => item.value !== null)"
        :key="amount.currency"
        class="text-h6 text-weight-light"
        >{{ dashboard.view_wallet_value ? "••••" : amountLabel(amount) }}<br
      /></b>
      <b
        v-if="!amounts.some((item) => item.value !== null)"
        class="text-h6 text-weight-light"
        >{{ loading ? "Carregando" : "Posição atual indisponível" }}</b
      >
    </div>
    <div
      class="wallet-composition q-my-sm bg-grey-8"
      :aria-label="
        compositionReady
          ? 'Distribuição por carteira'
          : empty
            ? 'Carteira sem saldo'
            : 'Distribuição por carteira indisponível'
      "
    >
      <span
        v-for="row in compositionReady ? composition : []"
        :key="row.label"
        :style="{
          width: (row.value / compositionTotal) * 100 + '%',
          background: row.color,
        }"
        :title="row.label"
      />
    </div>
    <div v-if="error" role="alert" class="text-caption">
      {{ error }}
      <q-btn
        flat
        dense
        no-caps
        label="Tentar novamente"
        @click="$emit('retry')"
      />
    </div>
    <div class="actions row q-gutter-md q-mt-sm">
      <q-btn
        class="btn-pattern-transparent"
        no-caps
        @click="operation = 'deposit'"
        ><IconArrowDown
          width="24"
          height="24"
          class="btn-pattern-transparent-icon"
        />Depósito</q-btn
      >
      <q-btn
        class="btn-pattern-transparent"
        no-caps
        @click="operation = 'transfer'"
        ><IconTransfer
          width="24"
          height="24"
          class="btn-pattern-transparent-icon"
        />Transferência</q-btn
      >
      <q-btn
        class="btn-pattern-transparent"
        no-caps
        @click="router.push({ name: 'Saque' })"
        ><IconArrowUp
          width="24"
          height="24"
          class="btn-pattern-transparent-icon"
        />Saque</q-btn
      >
    </div>
    <q-dialog
      :model-value="!!operation"
      @update:model-value="!$event && (operation = null)"
    >
      <wallet-operation
        v-if="operation"
        :key="operation"
        :mode="operation"
        :model="walletModel"
        :submit-operation="
          operation === 'withdrawal' ? submitClientWalletOperation : null
        "
        @close="operation = null"
        @completed="
          operation = null;
          $emit('retry');
        "
      />
    </q-dialog>
  </div>
</template>
<script setup>
import {
  IconArrowDown,
  IconArrowUp,
  IconTransfer,
  IconEye,
  IconEyeOff,
} from "@tabler/icons-vue";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { submitClientWalletOperation } from "src/services/clientWalletOperations";
import WalletOperation from "./WalletOperation.vue";
import useStorage from "src/composables/system/useStorage";
import { useStoreLayout } from "src/stores/layoutStore";
import { storeToRefs } from "pinia";
import { amountLabel } from "src/services/walletPresentation";
const storeLayout = useStoreLayout();
const { dashboard } = storeToRefs(storeLayout);
const { setSystemViewValues } = useStorage();
const route = useRoute(),
  router = useRouter();
const operation = ref(null);
const props = defineProps({
  composition: { type: Array, default: () => [] },
  walletModel: { type: Object, default: null },
  amounts: { type: Array, default: () => [] },
  loading: Boolean,
  error: String,
  empty: Boolean,
});
const compositionTotal = computed(() =>
  props.composition.reduce((sum, row) => sum + row.value, 0),
);
const compositionReady = computed(
  () =>
    !props.loading &&
    !props.error &&
    !dashboard.value.view_wallet_value &&
    props.composition.length > 0 &&
    props.composition.every(
      (row) =>
        typeof row.value === "number" &&
        Number.isFinite(row.value) &&
        row.value >= 0 &&
        row.currency === props.composition[0].currency,
    ) &&
    compositionTotal.value > 0,
);
defineEmits(["retry"]);
const viewValues = async () => {
  storeLayout.setToggleViewWalletValues();
  await setSystemViewValues();
};
watch(
  () => route.query.modal,
  async (modal) => {
    if (modal !== "deposit") return;
    operation.value = "deposit";
    const query = { ...route.query };
    delete query.modal;
    await router.replace({ query });
  },
  { immediate: true },
);
</script>
<style scoped lang="sass">
.wallet-composition
  width: 84%
  height: 0.4rem
  display: flex
  border-radius: 8px
  overflow: hidden
.wallet-total-title
  font: 400 32px/1.4 Roboto, sans-serif
  color: #dcdcdc
.empty-usd
  font: 500 24px/1.1 Roboto, sans-serif
/* Seus estilos aqui */
.btn-pattern-transparent-icon
  background: linear-gradient(202.99deg, rgba(0, 0, 0, 0.24) 0.52%, rgba(0, 0, 0, 0.08) 51.12%, rgba(0, 0, 0, 0.04) 99.48%);
  border-radius: 4px
  padding: 4px
  margin-right: 8px
  color:#00A3FF
</style>

<style scoped>
@media (max-width: 599px) {
  .wallet-total .text-h3 {
    font-size: clamp(1.25rem, 7vw, 2rem);
    overflow-wrap: anywhere;
  }
}
</style>
