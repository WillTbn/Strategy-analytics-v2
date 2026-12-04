<template>
  <div class="theme-options" role="group" aria-label="Tema">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="theme-option"
      :class="[option.value, { 'border-active': selected === option.value }]"
      :aria-label="option.label"
      :aria-pressed="selected === option.value"
      :disabled="disabled || (controlled && !supported(option.label))"
      @click="selectTheme(option.value)"
    >
      <img
        v-if="selected === option.value"
        src="/img/preferences/check.svg"
        alt=""
      /><span>{{ option.label }}</span
      ><q-tooltip v-if="controlled && !supported(option.label)"
        >Tema ainda não disponível na API.</q-tooltip
      >
    </button>
  </div>
</template>
<script setup>
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useStoreLayout } from "src/stores/layoutStore";
import useStorage from "src/composables/system/useStorage";
const props = defineProps({
  modelValue: { type: String, default: undefined },
  catalog: { type: Array, default: null },
  disabled: Boolean,
});
const emit = defineEmits(["change"]);
const controlled = computed(() => props.modelValue !== undefined);
const supported = (name) =>
  props.catalog?.some((row) => (row.value || row.code || row) === name);
const selected = computed(() =>
  controlled.value
    ? options.find((option) => option.label === props.modelValue)?.value
    : system.value.theme,
);
const { system } = storeToRefs(useStoreLayout());
const { setSystemTheme } = useStorage();
const options = [
  { value: "bg-simulator", label: "Horizonte" },
  { value: "bg-theme-2", label: "Grafite" },
  { value: "bg-theme-3", label: "Aurora" },
];
const selectTheme = (value) => {
  const option = options.find((option) => option.value === value);
  if (props.disabled || (controlled.value && !supported(option?.label))) return;
  if (controlled.value) {
    emit("change", option.label);
    return;
  }
  system.value.theme = value;
  setSystemTheme();
};
</script>
<style scoped>
.theme-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.theme-option {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 12px;
  color: white;
  font-weight: 700;
  justify-content: center;
  height: 100px;
  min-width: 0;
  border: 1px solid #464646;
  border-radius: 4px;
  padding: 0;
  cursor: pointer;
}
.theme-option img {
  filter: brightness(0) invert(1);
}
.theme-option.border-active {
  border: 2px solid var(--active, #00a3ff);
}
.theme-option:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
@media (max-width: 599px) {
  .theme-options {
    gap: 12px;
  }
}
</style>
