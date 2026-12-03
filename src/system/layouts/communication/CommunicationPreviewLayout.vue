<template>
  <div class="communication-preview-layout">
    <q-card class="bg-transparent q-pa-md">
      <div class="col-12">
        <h2 class="text-h7">
          Comunicações
          <q-btn
            outline
            color="primary"
            dense
            no-caps
            @click.prevent="$emit('left')"
          >
            <IconWindowMaximize width="24" height="24" color="white" />
          </q-btn>
          <q-btn color="primary" flat no-caps :to="{ path: 'communication' }">
            Ver mais
            <IconArrowRight class="q-ml-xs" />
          </q-btn>
        </h2>
      </div>
      <div class="">
        <communication-directory
          v-if="state"
          :state="state"
          preview
          :draft="{}"
        /><communication-layout v-else :preview="true" />
      </div>
    </q-card>
  </div>
</template>

<script setup>
import { IconWindowMaximize } from "@tabler/icons-vue";
import { defineComponent } from "vue";
import CommunicationDirectory from "./CommunicationDirectory.vue";
defineProps({ state: { type: Object, default: null } });
import CommunicationLayout from "./CommunicationLayout.vue";
defineComponent({
  name: "CommunicationPreviewLayout",
});
const emit = defineEmits(["left"]);
// Seu código aqui
</script>

<style scoped>
.communication-preview-layout > .q-card {
  padding: 24px;
  border: 1px solid #efefef29;
  border-radius: 8px;
  background: linear-gradient(
    185deg,
    #0000003d,
    #00000014 51%,
    #0000000a
  ) !important;
}
.communication-preview-layout h2 {
  font:
    700 24px/1.5 Inter,
    sans-serif;
  margin: 0 0 24px;
}
</style>
