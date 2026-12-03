<template>
  <q-banner
    class="contract-section bg-transparent q-my-lg"
    rounded
    :class="{ 'active-section': isActive }"
  >
    <div class="row justify-between" style="align-items: center">
      <div class="col-12 col-md-8 row justify-between">
        <div class="col-12">
          <q-avatar size="32px" flat>
            <component :is="icon" color="#00a3ff" />
          </q-avatar>
          <span class="text-h6 q-ml-xs" style="vertical-align: middle">{{
            name
          }}</span>
        </div>
        <div class="col-12 col-md-5 q-pa-md">
          <span class="text-grey"> Saldo Atual/entrada: </span>
          <span class="text-primary q-mx-xs">
            {{ display(currentBalance) }}
          </span>
          |
          <span class="q-mx-xs text-grey">
            {{ display(currentEntry) }}
          </span>
        </div>
        <div class="col-auto q-pa-md">
          <span class="text-grey"> Próxima distribuição de lucros: </span>
          <span class="text-primary q-mx-xs">
            {{ display(profitDistributionBalance) }}
          </span>
          |
          <span class="text-gray">
            {{
              dashboard.view_wallet_value ? "••••" : dateLabel(distributionDate)
            }}
          </span>
        </div>
      </div>
      <div class="contract-mini-chart">
        <apexchart
          v-if="detailSeriesReady(miniSeries)"
          type="area"
          width="100%"
          height="112"
          :options="miniOptions"
          :series="miniSeries"
        />
        <div
          v-else
          class="row items-center text-caption"
          style="min-height: 112px"
        >
          Evolução indisponível
        </div>
      </div>
      <div class="col-auto" style="align-self: flex-end" v-show="!isActive">
        <q-btn
          @click="emit('select')"
          aria-label="Expandir contrato"
          class="border-primary border-radius-pattern"
          dense
        >
          <IconChevronDown
            width="24"
            height="24"
            class="btn-pattern-transparent-icon"
          />
        </q-btn>
      </div>
    </div>
    <q-slide-transition>
      <div class="q-pa-md" v-show="isActive">
        <slot></slot>

        <div class="row justify-between">
          <div class="col">
            <q-btn
              flat
              no-caps
              class="text-primary text-bold"
              size="lg"
              :to="id ? { name: 'contract', params: { id } } : undefined"
            >
              Ver Contrato
              <IconArrowRight class="q-ml-xs" />
            </q-btn>
          </div>
          <div class="col-auto">
            <q-btn
              @click="emit('closed')"
              aria-label="Recolher contrato"
              class="border-primary border-radius-pattern"
              dense
            >
              <IconChevronUp
                width="24"
                height="24"
                class="btn-pattern-transparent-icon"
              />
            </q-btn>
          </div>
        </div>
      </div>
    </q-slide-transition>
  </q-banner>
</template>

<script setup>
import Apexchart from "vue3-apexcharts";
import chartLocale from "apexcharts/dist/locales/pt-br.json";
import { detailSeriesReady } from "src/services/contractDetailPresentation";
import { storeToRefs } from "pinia";
import { useStoreLayout } from "src/stores/layoutStore";
import { amountLabel } from "src/services/walletPresentation";
import { dateLabel } from "src/services/financeService";
const props = defineProps({
  id: String,
  name: String,
  currency: String,
  currentBalance: Number,
  currentEntry: Number,
  profitDistributionBalance: Number,
  distributionDate: String,
  icon: String,
  isActive: Boolean,
  miniSeries: { type: Array, default: () => [] },
});
const miniOptions = {
  chart: {
    locales: [chartLocale],
    defaultLocale: "pt-br",
    toolbar: { show: false },
    background: "transparent",
  },
  theme: { mode: "dark" },
  colors: ["#00a3ff"],
  dataLabels: { enabled: false },
  stroke: { width: 1.5, curve: "straight" },
  fill: { type: "gradient", gradient: { opacityFrom: 0.2, opacityTo: 0 } },
  grid: { show: false, padding: { top: 0, bottom: -10 } },
  xaxis: {
    type: "datetime",
    labels: { style: { fontSize: "8px" } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: {
    opposite: true,
    labels: {
      style: { fontSize: "8px" },
      formatter: (value) =>
        new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(value),
    },
  },
  tooltip: { theme: "dark" },
  legend: { show: false },
};
const { dashboard } = storeToRefs(useStoreLayout());
const display = (value) =>
  dashboard.value.view_wallet_value
    ? "••••"
    : amountLabel({ value, currency: props.currency });
const emit = defineEmits(["select", "edit", "closed"]);
</script>

<style scoped lang="sass">
.contract-section
  padding:16px
  margin: 0 0 24px
  font-size: 14px
  :deep(.text-h6)
    font: 700 17px/1.35 Inter,sans-serif
  border-radius: 8px
  background: linear-gradient(202.99deg, rgba(0, 0, 0, 0.24) 0.52%, rgba(0, 0, 0, 0.08) 51.12%, rgba(0, 0, 0, 0.04) 99.48%)
  backdrop-filter: blur(32px)
  box-shadow: 4px 4px 12px 0px #0000003D
</style>

<style scoped>
.contract-mini-chart {
  width: 290px;
  max-width: 100%;
  min-width: 0;
}
@media (max-width: 599px) {
  .contract-section {
    padding: 8px;
  }
  .contract-section :deep(.q-banner__content) {
    min-width: 0;
  }
  .contract-section .q-pa-md {
    padding: 12px 0;
  }
}
</style>
