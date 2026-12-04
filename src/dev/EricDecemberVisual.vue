<template>
  <div class="qa-december bg-simulator">
    <nav>
      QA LOCAL · sem backend
      <select v-model="scenario" aria-label="Cenário QA">
        <option value="account">Etapa 1</option>
        <option value="codes">Etapa 2</option>
        <option value="lock">Comunicação bloqueada</option>
        <option value="themes">Temas</option>
      </select>
    </nav>
    <registration-shell
      v-if="scenario === 'account'"
      :step="1"
      title="Criar conta"
      ><registration-account-step
        @validated="notice = 'Validação local aprovada'" /></registration-shell
    ><registration-shell
      v-if="scenario === 'codes'"
      :step="2"
      title="Confirmar e-mail e celular"
      ><registration-email-step
        email="qa@example.test"
        phone-number="+5511987654321"
        :activate-phone="async () => true"
        :transport="transport"
        @confirmed="
          notice = 'E-mail e SMS confirmados no cenário local'
        " /></registration-shell
    ><level-access-dialog
      v-if="scenario === 'lock'"
      :required-level="2"
    /><theme-options v-if="scenario === 'themes'" />
    <p role="status">{{ notice }}</p>
  </div>
</template>
<script setup>
import { ref } from "vue";
import RegistrationShell from "src/system/components/registration/RegistrationShell.vue";
import RegistrationAccountStep from "src/system/components/registration/RegistrationAccountStep.vue";
import RegistrationEmailStep from "src/system/components/registration/RegistrationEmailStep.vue";
import LevelAccessDialog from "src/system/components/LevelAccessDialog.vue";
import ThemeOptions from "src/system/components/setting/ThemeOptions.vue";
const scenario = ref("account"),
  notice = ref("");
const transport = {
  confirmEmail: async (_email, code) => ({ succeeded: code === "EMAILQA" }),
  requestEmailConfirmation: async () => ({ accepted: true }),
  requestPhoneVerification: async () => ({ accepted: true }),
  confirmPhoneVerification: async (_phone, code) => ({
    succeeded: code === "123456",
  }),
};
</script>
<style scoped>
.qa-december {
  min-height: 100vh;
  color: #fff;
}
.qa-december nav {
  padding: 16px;
  background: #111;
}
.qa-december select {
  background: #234;
  color: #fff;
}
.qa-december > .theme-options {
  max-width: 760px;
  margin: 60px auto;
}
.qa-december > p {
  padding: 16px;
}
</style>
