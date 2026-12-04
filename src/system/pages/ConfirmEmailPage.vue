<template>
  <registration-shell :step="2" title="Confirmar e-mail e celular">
    <label-field label-input="E-mail">
      <q-input
        v-model.trim="email"
        v-bind="inputWhite"
        dense
        class="q-mb-lg"
        type="email"
        aria-label="E-mail"
        autocomplete="email"
      />
    </label-field>
    <registration-email-step :email="email" @back="login" @confirmed="login" />
  </registration-shell>
</template>
<script setup>
import { ref } from "vue";
import { inputWhite } from "src/Utils/ViewInput";
import { useRouter } from "vue-router";
import RegistrationShell from "src/system/components/registration/RegistrationShell.vue";
import RegistrationEmailStep from "src/system/components/registration/RegistrationEmailStep.vue";
import LabelField from "src/system/components/form/LabelField.vue";
import { pendingEmail } from "src/composables/system/usePendingEmail";
const email = ref(pendingEmail.value || "");
const router = useRouter();
const login = () =>
  router.push({ name: "login", query: { next: "/cadastro/etapa-3" } });
</script>
