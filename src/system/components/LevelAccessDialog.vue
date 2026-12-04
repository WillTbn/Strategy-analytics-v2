<template>
  <q-dialog :model-value="true" persistent backdrop-filter="blur(20px)">
    <q-card class="level-access-dialog tool border-primary">
      <div class="level-access-art">
        <img src="/figma/qa-eric/communication-lock.png" alt="" />
      </div>
      <h2>Desbloqueie essa Área ao atingir o Nível {{ requiredLevel }}!</h2>
      <p>
        Você pode subir de níveis ao acessar a Área Perfil e preencher
        documentos e informações patrimoniais. Faça isso agora e aproveite o
        máximo da plataforma!
      </p>
      <footer>
        <q-btn flat no-caps color="grey" :to="{ name: 'inicio' }"
          ><IconArrowLeft />Voltar</q-btn
        ><q-btn
          no-caps
          color="primary"
          :to="{
            path: '/system/config/profile',
            query: { tab: 'documentation' },
          }"
          >Quero Desbloquear a Área!<IconArrowRight
        /></q-btn>
      </footer>
    </q-card>
  </q-dialog>
</template>
<script setup>
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-vue";
defineProps({ requiredLevel: { type: Number, required: true } });
</script>
<style scoped>
.level-access-dialog {
  width: 572px;
  max-width: calc(100vw - 32px);
  padding: 32px;
  color: #fff;
  text-align: center;
  border: 2px solid #00a3ff;
  border-radius: 4px;
  background: linear-gradient(209deg, #79182340, #090c15cc 40%, #114d7640);
  box-shadow: 0 0 48px 12px #00a3ff3d;
}
.level-access-art {
  position: relative;
  width: 345px;
  max-width: 100%;
  height: 400px;
  margin: 0 auto;
  overflow: hidden;
}
.level-access-art img {
  position: absolute;
  max-width: none;
  width: 282.73%;
  height: 133.33%;
  left: -89.56%;
  top: -16.67%;
}
h2 {
  font:
    700 24px/1.5 Inter,
    sans-serif;
  margin: 16px 0 12px;
}
p {
  font:
    400 17px/1.35 Inter,
    sans-serif;
  color: #989898;
  margin: 0 0 40px;
}
footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}
footer :deep(.q-btn__content) {
  gap: 8px;
}
footer svg {
  width: 24px;
  height: 24px;
}
@media (max-width: 600px) {
  .level-access-dialog {
    padding: 24px;
  }
  .level-access-art {
    width: 190px;
    height: 220px;
  }
  h2 {
    font-size: 21px;
  }
  footer {
    flex-wrap: wrap;
  }
  footer .q-btn {
    font-size: 12px;
  }
}
</style>
