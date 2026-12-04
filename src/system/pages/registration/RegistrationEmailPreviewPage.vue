<template>
  <div>
    <aside v-if="notice" class="preview-note" role="status">{{ notice }}</aside>
    <registration-shell :step="2" title="Confirmar e-mail e celular"
      ><registration-email-step
        :email="registrationContext.email || pendingEmail"
        :phone-number="registrationContext.phoneNumber"
        :activate-phone="activatePhone"
        @back="back"
        @confirmed="confirmed"
    /></registration-shell>
  </div>
</template>
<script setup>
import { beginRegistrationLoading } from "src/services/registrationLoading";
import { ref, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import RegistrationShell from "src/system/components/registration/RegistrationShell.vue";
import RegistrationEmailStep from "src/system/components/registration/RegistrationEmailStep.vue";
import {
  registrationContext,
  registrationCredentials,
} from "src/composables/system/useRegistrationFlow";
import { pendingEmail } from "src/composables/system/usePendingEmail";
import useAuth from "src/composables/system/useAuth";
const router = useRouter(),
  notice = ref(""),
  { auth } = useAuth();
const back = () => {
  registrationCredentials.password = "";
  router.push("/cadastro/etapa-1");
};
const phoneAuthenticated = ref(false);
const activatePhone = async () => {
  if (phoneAuthenticated.value) return true;
  const password = registrationCredentials.password;
  if (!password) return false;
  phoneAuthenticated.value =
    (await auth(
      { person: registrationContext.email || pendingEmail.value, password },
      { path: "/cadastro/etapa-2" },
    )) === true;
  if (phoneAuthenticated.value) registrationCredentials.password = "";
  return phoneAuthenticated.value;
};
let finishLoading = () => {};
onBeforeUnmount(() => finishLoading());
const confirmed = async () => {
  const finish = beginRegistrationLoading("Abrindo seu cadastro…", 1);
  finishLoading = finish;
  try {
    if (phoneAuthenticated.value) {
      await router.push("/cadastro/etapa-3");
      return;
    }
    const password = registrationCredentials.password;
    registrationCredentials.password = "";
    if (password) {
      const success = await auth(
        { person: registrationContext.email || pendingEmail.value, password },
        { path: "/cadastro/etapa-3" },
      );
      if (!success)
        await router.push({
          name: "login",
          query: { next: "/cadastro/etapa-3" },
        });
    } else {
      notice.value = "E-mail confirmado. Entre na sua conta para continuar.";
      await router.push({
        name: "login",
        query: { next: "/cadastro/etapa-3" },
      });
    }
  } finally {
    finish();
  }
};
</script>
<style scoped>
.preview-note {
  padding: 12px 16px;
  background: #1d1d1d;
  color: white;
  font-size: 14px;
}
</style>
