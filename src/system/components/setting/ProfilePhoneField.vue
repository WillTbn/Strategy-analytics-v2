<template>
  <div>
    <q-input
      :model-value="modelValue"
      @update:model-value="update"
      type="tel"
      outlined
      dense
      :disable="disabled || !!state.busy"
      :aria-label="label"
      placeholder="+55 (11) 90000-0000"
      maxlength="24"
    >
      <template #append>
        <span v-if="confirmed" class="text-positive text-caption"
          >Número confirmado</span
        >
        <q-btn
          v-else-if="changed"
          flat
          dense
          no-caps
          color="primary"
          :label="
            remaining
              ? `00:${String(remaining).padStart(2, '0')}`
              : state.sentTo
                ? 'Não recebi o código'
                : 'Enviar código'
          "
          :disable="disabled || !!state.busy || remaining > 0"
          @click="send"
        />
      </template>
    </q-input>
    <template v-if="state.sentTo && !confirmed">
      <p class="text-caption q-mt-sm">
        Código enviado por SMS para ••••{{ state.sentTo.slice(-4) }}.
      </p>
      <q-input
        v-model="state.code"
        outlined
        dense
        label="Código"
        autocomplete="one-time-code"
        type="password"
        maxlength="12"
        :disable="disabled || !!state.busy"
        :error="!!state.error"
        :error-message="state.error"
      >
        <template #append
          ><q-btn
            flat
            dense
            no-caps
            color="primary"
            label="Confirmar código"
            :disable="disabled || !!state.busy || !state.code.trim()"
            @click="flow.confirm"
        /></template>
      </q-input>
    </template>
    <p v-else-if="state.error" class="text-negative text-caption" role="alert">
      {{ state.error }}
    </p>
  </div>
</template>
<script setup>
import { computed, reactive, ref, watch, onScopeDispose } from "vue";
import {
  createPhoneVerification,
  normalizePhoneNumber,
} from "src/services/phoneVerification";
import {
  requestPhoneVerification,
  confirmPhoneVerification,
} from "src/services/clientAccountService";
import {
  captureClientSession,
  isClientSessionCurrent,
} from "src/services/clientApi";
import { getApiErrorMessage } from "src/services/clientAuthService";
const props = defineProps({
  modelValue: String,
  original: String,
  label: String,
  disabled: Boolean,
});
const emit = defineEmits(["update:modelValue", "verified"]);
const state = reactive({
  format: "INTL",
  number: props.modelValue || "",
  code: "",
  sentTo: "",
  busy: "",
  error: "",
  message: "",
});
const verified = ref(""),
  now = ref(Date.now()),
  deadline = ref(0);
const timer = setInterval(() => {
  now.value = Date.now();
}, 1000);
const changed = computed(
  () =>
    !!normalizePhoneNumber(props.modelValue) &&
    normalizePhoneNumber(props.modelValue) !==
      normalizePhoneNumber(props.original),
);
const confirmed = computed(
  () =>
    changed.value && verified.value === normalizePhoneNumber(props.modelValue),
);
const remaining = computed(() =>
  Math.max(0, Math.ceil((deadline.value - now.value) / 1000)),
);
const flow = createPhoneVerification(state, {
  request: requestPhoneVerification,
  confirm: confirmPhoneVerification,
  capture: captureClientSession,
  isCurrent: isClientSessionCurrent,
  errorMessage: getApiErrorMessage,
  verified: () => {
    verified.value = state.sentTo;
    emit("verified", verified.value);
  },
});
function update(value) {
  emit("update:modelValue", value);
}
watch(
  () => props.modelValue,
  (value) => {
    state.number = value || "";
    flow.reset();
    verified.value = "";
    emit("verified", "");
  },
);
async function send() {
  if (remaining.value || props.disabled) return;
  await flow.send();
  if (state.sentTo) deadline.value = Date.now() + 60000;
}
onScopeDispose(() => {
  clearInterval(timer);
  flow.dispose();
});
</script>
