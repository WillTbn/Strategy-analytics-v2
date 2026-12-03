<template>
  <div class="row application-hybrid q-gutter-sm">
    <div class="col">
      <label-form textLabel="Valor à investir (R$)">
        <q-input
          input-class="text-dark"
          color="primary"
          bg-color="white"
          aria-label="Valor da aplicação"
          inputmode="decimal"
          v-model="highPerfomance.amount"
          lazy-rules
          dense
          :rules="[(val) => (val && val.length > 0) || 'Campo obrigatório.']"
          outlined
        />
      </label-form>
    </div>
    <div class="col">
      <label-form textLabel="Valor Médio de Aportes Mensais (R$)">
        <q-input
          input-class="text-dark"
          color="primary"
          bg-color="white"
          aria-label="Valor dos aportes mensais"
          inputmode="decimal"
          v-model="highPerfomance.amount_mensal"
          lazy-rules
          dense
          :rules="[(val) => (val && val.length > 0) || 'Campo obrigatório.']"
          outlined
        />
      </label-form>
    </div>
  </div>
</template>

<script setup>
import { defineComponent } from "vue";
import LabelForm from "src/system/components/form/LabelForm.vue";
import { useInvestmentStore } from "src/stores/investments";
import { storeToRefs } from "pinia";
const storeInvestment = useInvestmentStore();
const { highPerfomance } = storeToRefs(storeInvestment);
defineComponent({
  name: "ApplicationHybrid",
});
// Seu código aqui
</script>

<style scoped>
/* Seus estilos aqui */
</style>
