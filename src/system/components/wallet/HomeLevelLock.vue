<template>
  <div class="home-level-lock">
    <img src="/figma/qa-eric/level-lock.svg" alt="" />
    <p class="lock-title">
      Desbloqueie essa Área ao atingir o Nível {{ requiredLevel }}!
    </p>
    <p class="lock-description">{{ description }}</p>
    <div class="lock-action">
      <router-link
        :to="unlockProfileTarget(level, requiredLevel)"
        class="unlock-button"
        ><span class="unlock-icon"
          ><img src="/figma/qa-eric/unlock-arrow.svg" alt="" /></span
        >Quero Desbloquear a Área!</router-link
      >
    </div>
  </div>
</template>
<script setup>
import { unlockProfileTarget } from "src/services/homeLevelAccess";
defineProps({
  level: { type: Number, required: true },
  requiredLevel: { type: Number, required: true },
  description: { type: String, required: true },
});
</script>
<style scoped>
.home-level-lock {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 40px 0;
  width: 100%;
  min-width: 0;
  text-align: center;
}
.lock-title {
  margin: 0;
  font:
    500 20px/1.35 Inter,
    sans-serif;
  color: #fff;
}
.lock-description {
  margin: 0;
  width: 720px;
  max-width: 100%;
  color: #ffffffb8;
  font:
    400 16px / normal Inter,
    sans-serif;
}
.lock-action {
  padding-top: 12px;
}
.unlock-button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border: 1px solid #98989829;
  border-radius: 8px;
  background: linear-gradient(184deg, #ffffff29, #ffffff0a 50%, #ffffff03);
  backdrop-filter: blur(20px);
  box-shadow: 4px 4px 12px #0000003d;
  color: #fff;
  text-decoration: none;
  font:
    500 17px/1.35 Inter,
    sans-serif;
}
.unlock-icon {
  display: flex;
  padding: 4px;
  border-radius: 4px;
  background: linear-gradient(203deg, #0000003d, #00000014 51%, #0000000a);
}
.unlock-button:focus-visible {
  outline: 2px solid #00a3ff;
  outline-offset: 3px;
}
.unlock-button:hover {
  border-color: #ffffff66;
}
</style>
