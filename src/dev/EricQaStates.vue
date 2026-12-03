<template>
  <main class="eric-qa-states">
    <h1>QA local · itens 5, 6, 8 e 29 · dados fictícios · sem backend</h1>
    <label
      >Nível do perfil<select v-model.number="level" aria-label="Nível local">
        <option v-for="n in 4" :key="n" :value="n - 1">{{ n - 1 }}</option>
      </select></label
    >
    <label
      ><input v-model="hasLoans" type="checkbox" />Conta com empréstimo</label
    ><label
      ><input v-model="hasMessages" type="checkbox" />Conta com
      comunicados</label
    >
    <communication-preview-layout :level="level" :state="communications" />
    <home-loan-summary
      :level="level"
      :rows="hasLoans ? [{ id: 'fixture' }] : []"
      :model="{
        activeLabel: '1',
        totalLabel: 'R$ 1.000,00',
        nextLabel: 'R$ 100,00',
        repaidLabel: '10%',
      }"
    />
    <section class="tool qa-phone">
      <h2>Celular</h2>
      <profile-phone-field
        v-model="phone"
        original=""
        label="Celular"
        residence-country="BR"
      />
      <h2>Celular Secundário</h2>
      <profile-phone-field
        v-model="secondary"
        original=""
        label="Celular Secundário"
        residence-country="BR"
      />
      <p>
        SMS e código são controlados neste cenário. Nenhuma mensagem é enviada.
      </p>
    </section>
    <section class="tool qa-pep"><registration-employment-step /></section>
  </main>
</template>
<script setup>
import { computed, ref } from "vue";
import CommunicationPreviewLayout from "src/system/layouts/communication/CommunicationPreviewLayout.vue";
import HomeLoanSummary from "src/system/components/wallet/HomeLoanSummary.vue";
import ProfilePhoneField from "src/system/components/setting/ProfilePhoneField.vue";
import RegistrationEmploymentStep from "src/system/components/registration/RegistrationEmploymentStep.vue";
const level = ref(0),
  hasLoans = ref(false),
  hasMessages = ref(false),
  phone = ref(""),
  secondary = ref("");
const communications = computed(() => ({
  loading: false,
  error: "",
  data: {
    data: hasMessages.value
      ? [
          {
            id: "qa-only",
            title: "Comunicado fictício QA",
            summary: "Cenário controlado de listagem.",
            isRead: false,
          },
        ]
      : [],
    pagination: { totalPages: 1 },
  },
}));
</script>
<style scoped>
.eric-qa-states {
  padding: 32px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.eric-qa-states h1 {
  font:
    500 18px Inter,
    sans-serif;
}
.qa-phone {
  width: 468px;
  max-width: 100%;
  padding: 24px;
}
.qa-phone h2 {
  font:
    500 14px Inter,
    sans-serif;
}
.qa-pep {
  width: 760px;
  max-width: 100%;
  padding: 40px;
}
</style>
