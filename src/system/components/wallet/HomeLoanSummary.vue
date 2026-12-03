<template>
  <section class="home-loans">
    <header>
      <h2>Empréstimos</h2>
      <router-link to="/system/leverage"
        >Ver mais <IconArrowRight width="24" height="24"
      /></router-link>
    </header>
    <p v-if="loading" role="status">Carregando empréstimos…</p>
    <div v-else-if="error" role="alert">
      Não foi possível consultar os empréstimos.
      <q-btn flat no-caps label="Tentar novamente" @click="$emit('retry')" />
    </div>
    <div v-else class="home-loan-cards">
      <card-resume-leverage
        v-for="card in cards"
        :key="card.title"
        v-bind="card"
      />
    </div>
  </section>
</template>
<script setup>
import { computed } from "vue";
import CardResumeLeverage from "src/system/components/cardResume/CardResumeLeverage.vue";
// Presentation only: amounts and repayment percentages must come from a confirmed projection.
const props = defineProps({
  model: { type: Object, default: () => ({}) },
  loading: Boolean,
  error: { type: [String, Object], default: null },
});
defineEmits(["retry"]);
const cards = computed(() => [
  {
    title: "Empréstimos Vigentes",
    text: props.model.activeLabel || "—",
    iconSrc: "/figma/my-leverage/overview-loans.svg",
  },
  {
    title: "Valor Total Vigente",
    text: props.model.totalLabel || "—",
    description: props.model.conversionLabel,
    iconSrc: "/figma/my-leverage/overview-debt.svg",
  },
  {
    title: "Próxima Parcela",
    text: props.model.nextLabel || "—",
    description: props.model.dueLabel,
    iconSrc: "/figma/my-leverage/overview-installment.svg",
  },
  {
    title: "Quitação",
    text: props.model.repaidLabel || "—",
    description: props.model.endLabel,
    icon: "IconChartPie",
  },
]);
</script>
<style scoped>
.home-loans {
  padding: 24px;
  border: 1px solid #efefef29;
  border-radius: 8px;
  background: linear-gradient(183deg, #0000003d, #00000014 51%, #0000000a);
  box-shadow: 4px 4px 12px #0000003d;
  backdrop-filter: blur(20px);
  margin-top: 40px;
}
.home-loans header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
}
.home-loans h2 {
  font:
    700 24px/1.5 Inter,
    sans-serif;
  margin: 0;
}
.home-loans a {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #00a3ff;
  text-decoration: none;
  font:
    500 20px/1 Roboto,
    sans-serif;
}
.home-loan-cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 48px;
}
.home-loan-cards :deep(.card-resume-leverage) {
  font-family: Roboto, sans-serif;
  border: 0;
}
.home-loan-cards :deep(.resume-value) {
  gap: 12px;
}
.home-loan-cards :deep(.resume-value small) {
  font-size: 16px;
}
@media (max-width: 1500px) {
  .home-loan-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }
}
@media (max-width: 700px) {
  .home-loans {
    padding: 16px;
  }
  .home-loan-cards {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}
</style>
