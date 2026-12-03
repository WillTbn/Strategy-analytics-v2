<template>
  <div class="visual-home">
    <balancecurrent-layout
      :home="state"
      :card-amounts="cardAmounts"
      :wallets="emptyResource"
      :deposits="deposits"
      :profile="profile"
    /><resume-contracts-layout
      :state="state"
      :presentations="presentations"
    /><communication-preview-layout
      :state="communication"
      :level="3"
    /><home-loan-summary :model="loans" :level="3" :rows="[{ id: 'qa' }]" />
  </div>
</template>
<script setup>
import note0 from "./assets/home-note-0.png";
import note1 from "./assets/home-note-1.png";
import note2 from "./assets/home-note-2.png";
import { reactive } from "vue";
import { useStoreLayout } from "src/stores/layoutStore";
import BalancecurrentLayout from "src/system/layouts/wallet/BalancecurrentLayout.vue";
import ResumeContractsLayout from "src/system/layouts/wallet/ResumeContractsLayout.vue";
import CommunicationPreviewLayout from "src/system/layouts/communication/CommunicationPreviewLayout.vue";
import HomeLoanSummary from "src/system/components/wallet/HomeLoanSummary.vue";
const layout = useStoreLayout();
layout.dashboard.view_wallet_value = false;
const available = (value) => ({ status: "Available", value });
const series = [
  {
    name: "Contrato",
    data: Array.from({ length: 24 }, (_, i) => ({
      x: Date.UTC(2025, i, 1),
      y: 100000 + i * 3000 + (i % 4) * 5000,
    })),
  },
];
const state = reactive({
  loading: false,
  error: "",
  data: {
    access: { financialStatus: "Available" },
    wallets: {
      status: "Available",
      currencyIsoCode: "BRL",
      deposit: available(35000),
      strategy: available(1654960),
      patrimony: available(2450000),
      total: available(4139960),
    },
    contracts: {
      status: "Available",
      totalItems: 1,
      items: [
        {
          id: "qa-home",
          name: "Nome do Contrato XPTO 2024 - 2030",
          currencyCode: "BRL",
          businessStatus: { code: "ACTIVE" },
          myParticipation: { allocatedAmount: 2192.27 },
        },
      ],
    },
    chart: {
      status: "Available",
      currencyIsoCode: "BRL",
      points: series[0].data.map((p) => ({
        atUtc: new Date(p.x).toISOString(),
        value: p.y,
      })),
    },
  },
});
const emptyResource = { loading: false, error: "", data: [] },
  deposits = {
    loading: false,
    error: "",
    data: {
      hasCompletedDeposit: true,
      firstDepositAtUtc: "2025-01-01T00:00:00Z",
    },
  },
  profile = {
    loading: false,
    error: "",
    data: { customerSinceUtc: "2024-01-01T00:00:00Z" },
  };
const composition = [
  "EUA (US)",
  "China (CN)",
  "Reino Unido (UK)",
  "Europa (EU)",
  "Suíça (CH)",
  "Blockchain (DLT)",
].map((label, i) => ({
  label,
  value: [22.19, 15.97, 15.38, 12.5, 20.63, 13.33][i],
}));
const presentations = {
  "qa-home": {
    legends: {
      Contrato: { current: "+27,8%", accumulated: "+147,84%" },
      "S&P 500": { current: "+27,8%", accumulated: "+147,84%" },
    },
    currentBalance: 2192.27,
    nextAmount: 2192.27,
    nextDate: "2026-12-02",
    performance: {
      absolute: series,
      percent: series.map((s) => ({
        ...s,
        data: s.data.map((p) => ({ ...p, y: p.y / 10000 })),
      })),
      comparison: {
        percent: [
          {
            name: "S&P 500",
            data: series[0].data.map((p) => ({ ...p, y: p.y / 12000 })),
          },
        ],
      },
    },
    composition,
  },
};
const cardAmounts = Object.fromEntries(
  [
    ["deposit", 35000, 6176.32],
    ["strategy", 1654960, 292044.84],
    ["assets", 2450000, 432349.5],
    ["total", 4139960, 730570.66],
  ].map(([key, brl, usd]) => [
    key,
    [
      { currency: "BRL", value: brl },
      { currency: "USD", value: usd },
    ],
  ]),
);
const communication = {
  loading: false,
  error: "",
  data: {
    data: [
      "Comunicados S.A",
      "Insight Simplificado",
      "Relatórios Econômicos",
    ].map((typeLabel, i) => ({
      id: "qa-note-" + i,
      title: "Comunicado demonstrativo para revisão visual da Home",
      summary:
        "Conteúdo fictício para conferir tipografia, espaçamento e distribuição dos elementos.",
      typeLabel,
      typeColor: ["#e5ffad", "#a5e7ff", "#ffd3a5"][i],
      publishedAtUtc: "2026-11-25T10:30:00Z",
      isRead: true,
      author: "Strategy Analytics",
      image: [note0, note1, note2][i],
    })),
  },
};
const loans = {
  activeLabel: "02 ativos",
  totalLabel: "R$ 482.791,00",
  conversionLabel: "(USD 85,196.39)",
  nextLabel: "R$ 2.192,27",
  dueLabel: "Venc.: 02/06/25",
  repaidLabel: "66% pago",
  endLabel: "Fim: 02/06/28",
};
</script>
<style scoped>
.visual-home {
  margin: 40px 48px;
}
@media (max-width: 599px) {
  .visual-home {
    margin: 16px;
  }
}
</style>
