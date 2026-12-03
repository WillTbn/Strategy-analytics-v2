<template>
  <div class="profile-phone">
    <div class="phone-number-row">
      <q-btn
        class="phone-country-button"
        flat
        no-caps
        :disable="disabled || !!state.busy"
        :aria-label="'País do ' + label"
        :aria-expanded="countryOpen"
        aria-haspopup="listbox"
      >
        <img
          v-if="country"
          class="phone-flag"
          :src="'/figma/qa-eric/flags/' + country + '.svg'"
          alt=""
        /><span>{{ selected?.code || "…" }}</span
        ><img src="/figma/qa-eric/phone-chevron.svg" alt="" />
        <q-menu
          v-model="countryOpen"
          class="phone-country-menu"
          :offset="[0, 4]"
          @before-show="search = ''"
        >
          <q-input
            v-model="search"
            borderless
            dense
            autofocus
            placeholder="Buscar país ou código"
            aria-label="Buscar país ou código"
            class="phone-country-search"
            ><template #prepend
              ><img src="/figma/qa-eric/country-search.svg" alt="" /></template
          ></q-input>
          <q-list
            role="listbox"
            :aria-label="'País do ' + label"
            class="phone-country-list"
          >
            <q-item
              v-for="option in filteredCountries"
              :key="option.iso"
              clickable
              v-close-popup
              role="option"
              :aria-selected="option.iso === country"
              :class="{ selected: option.iso === country }"
              @click="selectCountry(option.iso)"
              ><q-item-section
                ><span class="country-option-label"
                  ><img
                    class="phone-flag"
                    :src="'/figma/qa-eric/flags/' + option.iso + '.svg'"
                    alt=""
                    loading="lazy"
                  />{{ option.label }}</span
                ></q-item-section
              ><q-item-section
                v-if="option.iso === country"
                side
                class="country-check"
                >✓</q-item-section
              ><q-item-section side>{{ option.code }}</q-item-section></q-item
            >
            <q-item v-if="!filteredCountries.length"
              ><q-item-section>Nenhum país encontrado.</q-item-section></q-item
            >
          </q-list>
        </q-menu>
      </q-btn>
      <q-input
        class="phone-number-input"
        :model-value="national"
        @update:model-value="updateNumber"
        type="tel"
        outlined
        dense
        :disable="disabled || !!state.busy"
        :aria-label="label"
        :placeholder="
          country === 'BR' ? '(DDD) 00000-0000' : 'Número do celular'
        "
        :mask="country === 'BR' ? '(##) #####-####' : undefined"
        :maxlength="country === 'BR' ? 15 : 18"
      >
        <template #prepend
          ><img src="/figma/qa-eric/phone.svg" alt=""
        /></template>
        <template #append>
          <span v-if="confirmed" class="phone-confirmed"
            ><img src="/figma/qa-eric/confirmed-dot.svg" alt="" />Número
            confirmado</span
          >
          <q-btn
            v-else-if="changed"
            class="phone-send"
            :class="{ 'phone-send--resend': state.sentTo && !remaining }"
            unelevated
            no-caps
            :label="
              remaining
                ? verificationCountdown(remaining)
                : state.sentTo
                  ? 'Não recebi o código'
                  : 'Enviar código'
            "
            :disable="disabled || !!state.busy || remaining > 0"
            :loading="state.busy === 'send'"
            @click="send"
          />
        </template>
      </q-input>
    </div>
    <template v-if="state.sentTo && !confirmed">
      <label class="phone-code-label">Código</label>
      <div class="phone-code-row">
        <q-input
          v-model="state.code"
          class="phone-code-input"
          outlined
          dense
          autocomplete="one-time-code"
          :aria-label="'Código do ' + label"
          type="password"
          maxlength="12"
          :disable="disabled || !!state.busy"
          :error="!!state.error"
          hide-bottom-space
          no-error-icon
        /><q-btn
          unelevated
          no-caps
          class="phone-confirm-button"
          label="Confirmar código"
          :loading="state.busy === 'confirm'"
          :disable="disabled || !!state.busy || !state.code.trim()"
          @click="flow.confirm"
        />
      </div>
      <p v-if="state.error" class="phone-error" role="alert">
        {{ state.error }}
      </p>
      <p v-else class="phone-help">
        Enviamos um código por SMS para ••••{{ state.sentTo.slice(-4) }}.
      </p>
    </template>
    <p v-else-if="state.error" class="phone-error" role="alert">
      {{ state.error }}
    </p>
  </div>
</template>
<script setup>
import { computed, reactive, ref, watch, onScopeDispose } from "vue";
import {
  createPhoneVerification,
  normalizePhoneNumber,
  verificationCountdown,
} from "src/services/phoneVerification";
import {
  phoneCountryOptions,
  searchPhoneCountries,
  splitProfilePhone,
  profilePhoneValue,
} from "src/services/profilePhoneCountry";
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
  residenceCountry: String,
  countries: { type: Array, default: () => [] },
  locale: { type: String, default: "pt-BR" },
});
const emit = defineEmits(["update:modelValue", "verified", "country-changed"]);
const initial = splitProfilePhone(props.modelValue, props.residenceCountry);
const country = ref(initial.country),
  national = ref(initial.national),
  search = ref(""),
  countryOpen = ref(false);
const options = computed(() =>
  phoneCountryOptions(props.countries, props.locale),
);
const filteredCountries = computed(() =>
  searchPhoneCountries(options.value, search.value),
);
const selected = computed(() =>
  options.value.find((x) => x.iso === country.value),
);
const state = reactive({
  format: country.value === "BR" ? "BR" : "INTL",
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
const baselineCountry = computed(
  () => splitProfilePhone(props.original, props.residenceCountry).country,
);
const changed = computed(
  () =>
    !!normalizePhoneNumber(props.modelValue) &&
    (normalizePhoneNumber(props.modelValue) !==
      normalizePhoneNumber(props.original) ||
      country.value !== baselineCountry.value),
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
function resetVerification() {
  flow.reset();
  verified.value = "";
  deadline.value = 0;
  emit("verified", "");
}
function publishNumber() {
  resetVerification();
  state.format = country.value === "BR" ? "BR" : "INTL";
  state.number = profilePhoneValue(country.value, national.value);
  emit("update:modelValue", state.number);
}
function updateNumber(value) {
  national.value = value || "";
  publishNumber();
}
function selectCountry(iso) {
  country.value = iso;
  publishNumber();
  emit("country-changed", country.value !== baselineCountry.value);
}
watch(
  () => props.modelValue,
  (value) => {
    if (
      profilePhoneValue(country.value, national.value) !==
      normalizePhoneNumber(value)
    ) {
      const parts = splitProfilePhone(value, props.residenceCountry);
      country.value = parts.country;
      national.value = parts.national;
    }
    state.number = value || "";
    state.format = country.value === "BR" ? "BR" : "INTL";
    resetVerification();
  },
);
watch(
  () => props.residenceCountry,
  (value) => {
    if (!state.number && !country.value)
      country.value = splitProfilePhone("", value).country;
  },
);
async function send() {
  if (remaining.value || props.disabled) return;
  await flow.send();
  if (state.sentTo) {
    now.value = Date.now();
    deadline.value = now.value + 60000;
  }
}
onScopeDispose(() => {
  clearInterval(timer);
  flow.dispose();
});
</script>
<style scoped>
.profile-phone {
  width: 100%;
  min-width: 0;
}
.phone-number-row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  min-width: 0;
}
.phone-country-button {
  flex: none;
  min-width: 86px;
  height: 40px;
  padding: 0 8px 0 10px;
  border: 1px solid #dcdcdc;
  border-radius: 4px;
  background: #fff;
  color: #1a1a1a;
  font:
    400 14px/22px Roboto,
    sans-serif;
}
.phone-country-button :deep(.q-btn__content) {
  gap: 6px;
  flex-wrap: nowrap;
}
.phone-country-button span {
  white-space: nowrap;
}
.phone-number-input {
  flex: 1;
  min-width: 0;
}
.phone-number-input :deep(.q-field__control),
.phone-code-input :deep(.q-field__control) {
  height: 40px;
  min-height: 40px;
  padding: 0 6px 0 12px;
  background: white;
  border: 1px solid #dcdcdc;
  border-radius: 4px;
}
.phone-number-input :deep(.q-field__control:before),
.phone-number-input :deep(.q-field__control:after),
.phone-code-input :deep(.q-field__control:before),
.phone-code-input :deep(.q-field__control:after) {
  display: none;
}
.phone-number-input :deep(.q-field__native),
.phone-code-input :deep(.q-field__native) {
  color: #1a1a1a;
  font:
    400 14px/22px Roboto,
    sans-serif;
  min-width: 0;
}
.phone-number-input :deep(.q-field__prepend),
.phone-number-input :deep(.q-field__append),
.phone-code-input :deep(.q-field__marginal) {
  height: 38px;
}
.phone-number-input :deep(input::placeholder) {
  color: #989898;
  opacity: 1;
}
.phone-send {
  min-height: 23px;
  padding: 2px 8px;
  border-radius: 2px;
  background: #00a3ff;
  color: #fff;
  font:
    400 12px/19px Roboto,
    sans-serif;
  white-space: nowrap;
}
.phone-send--resend {
  border: 1px solid #00a3ff;
  color: #00a3ff;
  background: transparent;
}
.phone-confirmed {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #52c41a;
  font:
    400 12px/1.3 Roboto,
    sans-serif;
  white-space: nowrap;
}
.phone-code-label {
  display: block;
  margin: 16px 0 8px;
  color: #fff;
  font:
    500 14px/1.35 Inter,
    sans-serif;
}
.phone-code-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.phone-code-input {
  flex: 1;
  min-width: 0;
}
.phone-code-input.q-field--error :deep(.q-field__control) {
  border-color: #e7000b;
}
.phone-confirm-button {
  height: 40px;
  background: #00a3ff;
  color: white;
  padding: 0 12px;
  font:
    400 14px/22px Roboto,
    sans-serif;
}
.phone-help,
.phone-error {
  margin: 8px 0 0;
  font:
    400 12px/1.35 Inter,
    sans-serif;
  overflow-wrap: anywhere;
}
.phone-help {
  color: #989898;
}
.phone-error {
  color: #ff4d4f;
}
.phone-country-button:focus-visible {
  outline: 2px solid #00a3ff;
  outline-offset: 2px;
}
</style>
<style>
.phone-country-menu {
  width: 320px;
  max-width: calc(100vw - 24px);
  padding: 4px;
  border: 1px solid #ffffff1f;
  border-radius: 8px;
  background: #1c212b;
  color: #f2f5fa;
  box-shadow: 0 8px 24px #00000059;
}
.phone-country-search {
  padding: 0 12px;
  background: #ffffff0f;
  border-radius: 6px;
}
.phone-country-search .q-field__control {
  height: 36px;
  min-height: 36px;
}
.phone-country-search .q-field__native {
  color: #f2f5fa;
  font:
    400 14px Inter,
    sans-serif;
}
.phone-country-search input::placeholder {
  color: #f2f5fa99;
  opacity: 1;
}
.phone-country-list {
  max-height: 280px;
  overflow-y: auto;
}
.phone-country-list .q-item {
  min-height: 36px;
  padding: 0 12px;
  margin-top: 2px;
  border-radius: 6px;
  font:
    400 14px / normal Inter,
    sans-serif;
}
.phone-country-list .q-item.selected {
  background: #2199fa2e;
  font-weight: 500;
}
.phone-country-list .q-item__section--side {
  color: #f2f5fab8;
}
.phone-country-list .country-check {
  color: #2199fa;
}
</style>

<style scoped>
.phone-flag {
  display: block;
  width: 16px;
  height: 12px;
  object-fit: contain;
  flex: none;
}
.country-option-label {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
