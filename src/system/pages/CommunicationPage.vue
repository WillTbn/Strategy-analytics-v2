<template>
  <q-page>
    <resource-state :state="status.state" @retry="load">
      <communication-page-shell
        :inert="locked || undefined"
        :aria-hidden="locked || undefined"
      >
        <communication-directory
          v-if="locked"
          :state="{ loading: false, error: null, data: [] }"
          :draft="{}"
        />
        <communication-layout v-else-if="level != null" />
      </communication-page-shell>
    </resource-state>
    <level-access-dialog v-if="locked" :required-level="2" />
  </q-page>
</template>
<script setup>
import { computed, onScopeDispose } from "vue";
import CommunicationPageShell from "src/system/layouts/communication/CommunicationPageShell.vue";
import CommunicationLayout from "src/system/layouts/communication/CommunicationLayout.vue";
import CommunicationDirectory from "src/system/layouts/communication/CommunicationDirectory.vue";
import LevelAccessDialog from "src/system/components/LevelAccessDialog.vue";
import ResourceState from "src/system/components/finance/ResourceState.vue";
import { useFinanceResource } from "src/composables/useFinanceResource";
import { getOnboardingStatus } from "src/services/clientAccountService";
import { confirmedProfileLevel } from "src/services/homeLevelAccess";
const status = useFinanceResource();
const level = computed(() =>
  confirmedProfileLevel(status.state.data?.documentLevel),
);
const locked = computed(() => level.value != null && level.value < 2);
const load = () =>
  status.load(async () => {
    const result = await getOnboardingStatus();
    if (confirmedProfileLevel(result?.documentLevel) == null)
      throw Error("Nível indisponível.");
    return result;
  });
load();
onScopeDispose(status.reset);
</script>
