<template>
  <div class="home-contract-charts">
    <section class="home-evolution" aria-label="Evolução do contrato">
      <div class="chart-controls">
        <div role="group" aria-label="Unidade da evolução">
          <button
            v-for="u in ['percent', 'absolute']"
            :key="u"
            :aria-pressed="unit === u"
            :disabled="!ready(model.performance?.[u])"
            @click="unit = u"
          >
            {{ u === "percent" ? "Percentual" : "Absoluto" }}
          </button>
        </div>
        <div role="group" aria-label="Período da evolução">
          <button
            v-for="p in periods"
            :key="p"
            :aria-pressed="period === p"
            :disabled="!ready(source)"
            @click="period = p"
          >
            {{ p }}
          </button>
        </div>
      </div>
      <div class="evolution-body">
        <apexchart
          v-if="ready(source)"
          type="area"
          height="260"
          :options="lineOptions"
          :series="visibleSeries"
        />
        <p v-else class="chart-empty">Evolução do contrato indisponível.</p>
        <aside>
          <q-toggle
            v-model="compare"
            dense
            label="Comparar Contrato"
            :disable="!ready(comparison)"
          />
          <div
            v-for="series in visibleSeries"
            :key="series.name"
            class="series-legend"
          >
            <i
              :style="{
                background:
                  colors[visibleSeries.indexOf(series) % colors.length],
              }"
            /><span>{{ series.name }}</span>
            <div class="legend-values">
              <strong>{{ model.legends?.[series.name]?.current || "—" }}</strong
              ><small v-if="model.legends?.[series.name]?.accumulated">{{
                model.legends[series.name].accumulated
              }}</small>
            </div>
          </div>
        </aside>
      </div>
    </section>
    <section class="home-composition" aria-label="Composição do contrato">
      <template v-if="composition.length">
        <apexchart
          type="donut"
          width="190"
          height="190"
          :options="donutOptions"
          :series="composition.map((row) => Number(row.value))"
        />
        <ul>
          <li v-for="(row, i) in composition" :key="row.label">
            <span
              ><i :style="{ background: colors[i % colors.length] }" />{{
                row.label
              }}</span
            ><strong>{{ percent(row.value) }}</strong>
          </li>
        </ul>
      </template>
      <p v-else class="chart-empty">Composição do contrato indisponível.</p>
    </section>
  </div>
</template>
<script setup>
import { computed, ref, watch } from "vue";
import Apexchart from "vue3-apexcharts";
import chartLocale from "apexcharts/dist/locales/pt-br.json";
import { contractSeriesPeriod } from "src/services/contractDirectory";
import {
  detailSeriesReady as ready,
  validDetailComposition,
  detailPercent as percent,
} from "src/services/contractDetailPresentation";
const props = defineProps({ model: { type: Object, default: () => ({}) } });
const unit = ref("percent"),
  period = ref("Máximo"),
  compare = ref(false);
const colors = [
  "#00a3ff",
  "#ff8f8f",
  "#e3f271",
  "#9875ff",
  "#00c5c5",
  "#ffc775",
  "#d582e3",
];
watch(
  () => props.model.performance,
  (performance) => {
    if (!ready(performance?.[unit.value])) {
      unit.value = ready(performance?.percent) ? "percent" : "absolute";
    }
  },
  { immediate: true },
);
const source = computed(() => props.model.performance?.[unit.value]);
const comparison = computed(
  () => props.model.performance?.comparison?.[unit.value],
);
const visibleSeries = computed(() =>
  contractSeriesPeriod(
    compare.value && ready(comparison.value)
      ? [...(source.value || []), ...comparison.value]
      : source.value,
    period.value,
  ),
);
const periods = computed(() => [
  String(
    ready(source.value)
      ? new Date(
          Math.max(...source.value.flatMap((s) => s.data.map((p) => p.x))),
        ).getUTCFullYear()
      : new Date().getFullYear(),
  ),
  "1M",
  "6M",
  "12M",
  "Máximo",
]);
const composition = computed(() =>
  validDetailComposition(props.model.composition)
    ? props.model.composition
    : [],
);
const base = {
  chart: {
    locales: [chartLocale],
    defaultLocale: "pt-br",
    background: "transparent",
    toolbar: { show: false },
  },
  theme: { mode: "dark" },
  colors,
  dataLabels: { enabled: false },
  legend: { show: false },
  tooltip: { theme: "dark" },
};
const lineOptions = computed(() => ({
  ...base,
  stroke: { curve: "straight", width: 2 },
  fill: { type: "gradient", gradient: { opacityFrom: 0.18, opacityTo: 0 } },
  grid: { borderColor: "#ffffff14" },
  xaxis: { type: "datetime", labels: { style: { fontSize: "9px" } } },
  yaxis: {
    opposite: true,
    labels: {
      formatter: (v) =>
        unit.value === "percent"
          ? percent(v)
          : new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(v),
      style: { fontSize: "9px" },
    },
  },
}));
const donutOptions = computed(() => ({
  ...base,
  labels: composition.value.map((row) => row.label),
  stroke: { width: 0 },
  plotOptions: {
    pie: {
      donut: {
        size: "76%",
        labels: {
          show: true,
          name: { show: true },
          value: { show: false },
          total: {
            show: true,
            showAlways: true,
            label: "Setores",
            fontSize: "12px",
            color: "#989898",
            formatter: () => "",
          },
        },
      },
    },
  },
}));
</script>
<style scoped>
.home-contract-charts {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 24px;
  width: 100%;
}
.home-contract-charts section {
  min-width: 0;
  border: 1px solid #efefef14;
  border-radius: 4px;
  background: linear-gradient(185deg, #00000014, #0000000a);
  padding: 12px;
}
.chart-controls {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.chart-controls [role="group"] {
  display: flex;
  gap: 8px;
}
.chart-controls button {
  border: 0;
  background: transparent;
  color: #bdbdbd;
  font:
    10px Inter,
    sans-serif;
  padding: 4px 8px;
  border-radius: 2px;
  cursor: pointer;
}
.chart-controls button[aria-pressed="true"] {
  background: #ffffff26;
  color: white;
}
.chart-controls button:disabled {
  opacity: 0.5;
  cursor: default;
}
.evolution-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 140px;
  align-items: start;
}
.evolution-body aside {
  padding: 4px;
  font-size: 10px;
}
.evolution-body aside :deep(.q-toggle__label) {
  font-size: 10px;
}
.legend-values {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  color: white;
}
.legend-values strong {
  font:
    500 17px/1.3 Roboto,
    sans-serif;
}
.legend-values small {
  font-size: 10px;
  border-radius: 12px;
  background: #ffffff14;
  padding: 2px 6px;
  color: #989898;
}
.series-legend {
  flex-wrap: wrap;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  color: #bdbdbd;
}
.home-composition {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}
.home-composition ul {
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1;
  min-width: 0;
}
.home-composition li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font:
    12px/1.35 Inter,
    sans-serif;
  margin: 10px 0;
  color: #989898;
}
.home-composition li span {
  display: flex;
  align-items: center;
  gap: 8px;
}
.home-composition strong {
  font-weight: 400;
  color: #dcdcdc;
}
i {
  display: inline-block;
  width: 8px;
  height: 8px;
  flex-shrink: 0;
}
.chart-empty {
  min-height: 240px;
  display: grid;
  place-items: center;
  color: #989898;
  margin: 0;
  font-size: 14px;
}
@media (max-width: 1200px) {
  .home-contract-charts {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 599px) {
  .evolution-body {
    grid-template-columns: minmax(0, 1fr);
  }
  .home-composition {
    flex-wrap: wrap;
  }
  .home-composition ul {
    min-width: 180px;
  }
}
</style>
