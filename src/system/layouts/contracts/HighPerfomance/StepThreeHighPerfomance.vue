<template>
  <q-card class="step-three-high-perfomance tool-padding" bordered>
    <q-card-section>
      <p class="text-inter-24-700 text-bolder-weight">
        Modalidade de Aplicação
      </p>
      <p class="text-grey">
        Determina a forma como os valores serão investidos ao longo do tempo
      </p>
      <div class="application-options">
        <div
          class="application-option"
          v-for="(item, index) in list"
          :key="index"
        >
          <div
            class="col-12 badge-perfomance q-mb-sm cursor-pointer"
            :class="{ 'border-primary': highPerfomance.modality == item.title }"
            @click.prevent="setMode(item.title)"
            role="button"
            tabindex="0"
            @keydown.enter="setMode(item.title)"
            @keydown.space.prevent="setMode(item.title)"
          >
            <p>{{ item.title }}</p>
            <span class="text-grey">{{ item.subTitle }}</span>
          </div>
          <div class="col-12" v-if="highPerfomance.modality == item.title">
            <component :is="componetsMapsList[item.componentForm]" />
          </div>
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { defineComponent } from "vue";
import { useInvestmentStore } from "src/stores/investments";
import { storeToRefs } from "pinia";

import ApplicationUnique from "../Form/ApplicationUnique.vue";
import ApplicationAverage from "../Form/ApplicationAverage.vue";
import ApplicationHybrid from "../Form/ApplicationHybrid.vue";

const storeInvestment = useInvestmentStore();
const { highPerfomance } = storeToRefs(storeInvestment);
const componetsMapsList = {
  ApplicationUnique,
  ApplicationAverage,
  ApplicationHybrid,
};
defineComponent({
  name: "StepThreeHighPerfomance",
});
const list = [
  {
    title: "Aplicação Única",
    subTitle: "Valor investido apenas no início, sem aportes adicionais",
    componentForm: "ApplicationUnique",
  },
  {
    title: "Com Aportes Recorrentes",
    subTitle: "Valores semelhantes aplicados em intervalos mensais",
    componentForm: "ApplicationAverage",
  },
  {
    title: "Aplicação Híbrida",
    subTitle:
      "Início com aplicação maior seguido de aportes consecutivos menores",
    componentForm: "ApplicationHybrid",
  },
];

const setMode = (item) => {
  storeInvestment.setHighPerfomanceModality(item);
};
</script>

<style scoped>
.application-options {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.application-option {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.application-option .badge-perfomance {
  margin-bottom: 0;
}
.application-option :deep(.q-field__control) {
  min-height: 40px;
  height: 40px;
  background: #fff;
}
.application-option :deep(.q-field__native) {
  color: #1c1c1c !important;
}
.application-option :deep(.q-field__control:before) {
  border-color: #dcdcdc;
}
</style>
