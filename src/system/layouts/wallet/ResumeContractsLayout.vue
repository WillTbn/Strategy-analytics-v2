<template>
  <div class="resume-contracts-layout row justify-between q-my-md">
    <q-card
      class="bg-transparent"
      :class="[
        contractsAreEmpty(state) ? 'tool' : 'q-pa-md',
        dashboard.publicity_contract ? 'col-12 col-md-9' : 'col-12',
      ]"
    >
      <div class="col-12">
        <h2 class="text-h7">
          Contratos
          <q-btn color="primary" flat no-caps :to="{ name: 'Contratos' }">
            Ver mais
            <IconArrowRight class="q-ml-xs" />
          </q-btn>
        </h2>
      </div>
      <div class="col-12 card-wallet">
        <resource-state :state="state" @retry="$emit('retry')">
          <p
            v-if="state.data?.contracts?.status !== 'Available'"
            class="q-pa-md"
          >
            Contratos indisponíveis no momento.
          </p>
          <home-empty-state
            v-else-if="contractsAreEmpty(state)"
            kind="contracts"
          />
          <p v-else-if="!state.data.contracts.items?.length" class="q-pa-md">
            Não foi possível confirmar a lista de contratos.
          </p>
          <contract-section
            v-for="contract in state.data?.contracts?.status === 'Available'
              ? state.data.contracts.items || []
              : []"
            :key="contract.id"
            :name="contract.name || contract.publicCode"
            :id="contract.id"
            :currency="contract.currencyCode"
            :currentEntry="
              contract.myParticipation?.allocatedAmount == null
                ? null
                : Number(contract.myParticipation.allocatedAmount)
            "
            icon="IconFileDollar"
            :mini-series="
              presentations[contract.id]?.performance?.absolute || []
            "
            :current-balance="presentations[contract.id]?.currentBalance"
            :profit-distribution-balance="
              presentations[contract.id]?.nextAmount
            "
            :distribution-date="presentations[contract.id]?.nextDate"
            :isActive="contract.id === contractSection"
            @select="contractSelect(contract.id)"
            @closed="contractSection = null"
          >
            <home-contract-charts :model="presentations[contract.id] || {}" />
          </contract-section>
        </resource-state>
      </div>
    </q-card>
    <publicity-card
      v-if="dashboard.publicity_contract"
      @closed="dashboard.publicity_contract = false"
    />
  </div>
</template>

<script setup>
import HomeContractCharts from "src/system/components/wallet/HomeContractCharts.vue";
import { ref } from "vue";
import ContractSection from "src/system/components/wallet/ContractSection.vue";
import PublicityCard from "src/system/components/PublicityCard.vue";
import ResourceState from "src/system/components/finance/ResourceState.vue";
import { useStoreLayout } from "src/stores/layoutStore";
import { storeToRefs } from "pinia";
import HomeEmptyState from "src/system/components/wallet/HomeEmptyState.vue";
import { contractsAreEmpty } from "src/services/homePresentation";
defineProps({
  state: { type: Object, required: true },
  presentations: { type: Object, default: () => ({}) },
});
defineEmits(["retry"]);
const { dashboard } = storeToRefs(useStoreLayout());
const contractSection = ref(null);
const contractSelect = (id) => {
  contractSection.value = id;
};
</script>

<style scoped>
.resume-contracts-layout {
  gap: 40px;
  flex-wrap: nowrap;
  margin: 40px 0;
  align-items: stretch;
}
.resume-contracts-layout > .q-card {
  flex: 1;
  min-width: 0;
  width: auto;
  padding: 24px;
  border: 1px solid #efefef29;
  border-radius: 8px;
  background: linear-gradient(
    188deg,
    #0000003d,
    #00000014 51%,
    #0000000a
  ) !important;
}
.resume-contracts-layout > .publicity-card {
  flex: 0 0 340px;
}
.resume-contracts-layout h2 {
  margin: 0 0 24px;
  font:
    700 24px/1.5 Inter,
    sans-serif;
}
@media (max-width: 1400px) {
  .resume-contracts-layout {
    gap: 24px;
  }
  .resume-contracts-layout > .publicity-card {
    flex-basis: 260px;
  }
}
@media (max-width: 1023px) {
  .resume-contracts-layout {
    flex-wrap: wrap;
  }
  .resume-contracts-layout > .publicity-card {
    flex-basis: 100%;
  }
}

.card-wallet {
  max-height: 680px;
  overflow-y: auto;
}
@media (max-width: 1023px) {
  .resume-contracts-layout > .publicity-card {
    width: 100%;
    max-width: 100%;
    height: auto;
    flex-wrap: nowrap;
    margin-top: 16px;
  }
  .resume-contracts-layout :deep(.publicity-card .q-img) {
    min-height: 180px;
    flex: 0 0 180px;
  }
}
@media (max-width: 599px) {
  .card-wallet {
    max-height: none;
    overflow: visible;
  }
  .resume-contracts-layout > .q-card {
    padding: 16px;
  }
}
</style>
