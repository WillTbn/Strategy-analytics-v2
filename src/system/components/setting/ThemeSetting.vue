<template>
  <div class="theme-setting">
    <p>Tema</p>
    <theme-options
      :model-value="modelValue"
      :catalog="catalog"
      :disabled="disabled"
      @change="$emit('change', $event)"
    />
  </div>
</template>
<script setup>
defineProps({
  modelValue: { type: String, default: undefined },
  catalog: { type: Array, default: null },
  disabled: Boolean,
});
defineEmits(["change"]);
import ThemeOptions from "./ThemeOptions.vue";
</script>
<style scoped>
.theme-setting {
  min-width: 0;
}
p {
  margin: 0 0 12px;
  font:
    700 14px/1.35 Inter,
    sans-serif;
}
</style>
