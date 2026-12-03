<template>
  <div class="communication-preview-layout">
    <q-card class="bg-transparent q-pa-md">
      <div class="col-12">
        <h2 class="text-h7">
          Comunicações
          <q-btn
            v-if="level != null && level >= 2"
            class="communication-expand"
            outline
            color="primary"
            dense
            no-caps
            @click.prevent="$emit('left')"
          >
            <img src="/figma/qa-eric/communication-expand.svg" alt="" />
          </q-btn>
          <q-btn
            v-if="level != null && level >= 2"
            color="primary"
            flat
            no-caps
            class="communication-more"
            :to="{ path: '/system/communication' }"
          >
            Ver mais
            <img src="/figma/qa-eric/communication-more.svg" alt="" />
          </q-btn>
        </h2>
      </div>
      <div class="">
        <home-level-lock
          v-if="level != null && level < 2"
          :level="level"
          :required-level="2"
          description="Os comunicados, insights e relatórios econômicos da Strategy ficam disponíveis a partir do Nível 2. Veja no seu Perfil o que falta para subir de nível."
        />
        <p v-else-if="level == null" role="status">
          {{
            levelError
              ? "Não foi possível verificar o nível do perfil."
              : "Carregando comunicações…"
          }}
        </p>
        <communication-directory
          v-else-if="state"
          :state="state"
          preview
          :draft="{}"
        /><communication-layout v-else :preview="true" />
      </div>
    </q-card>
  </div>
</template>

<script setup>
import { defineComponent } from "vue";
import CommunicationDirectory from "./CommunicationDirectory.vue";
import HomeLevelLock from "src/system/components/wallet/HomeLevelLock.vue";
defineProps({
  state: { type: Object, default: null },
  level: { type: Number, default: null },
  levelError: { type: [String, Object], default: null },
});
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

<style scoped>
h2 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.communication-expand {
  min-width: 34px;
  min-height: 34px;
  padding: 4px;
  border-radius: 4px;
}
.communication-more {
  padding: 0;
  min-height: 24px;
  font:
    500 20px/1 Roboto,
    sans-serif;
  letter-spacing: 0.5px;
}
.communication-more :deep(.q-btn__content) {
  gap: 8px;
}
</style>
