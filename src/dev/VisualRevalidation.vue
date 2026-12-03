<template>
  <q-layout
    view="hhr lpR fFf"
    class="text-white themed-background"
    :class="
      scenario === 'home-grey'
        ? 'bg-theme-2'
        : scenario === 'home-blue'
          ? 'bg-theme-3'
          : 'bg-theme-1'
    "
  >
    <navbar-layout />
    <q-page-container
      ><q-page>
        <nav class="qa-controls" aria-label="Cenários locais">
          <strong>QA VISUAL · dados fictícios · sem backend</strong
          ><select v-model="scenario" aria-label="Estado Figma">
            <option v-for="s in scenarios" :key="s" :value="s">
              {{ s }}
            </option></select
          ><label v-if="scenario === 'property' || scenario === 'vehicle'"
            >Etapa local
            <select v-model.number="step" aria-label="Etapa local">
              <option
                v-for="n in scenario === 'property' ? 6 : 5"
                :key="n"
                :value="n - 1"
              >
                {{ n }}
              </option>
            </select></label
          >
        </nav>
        <div v-if="scenario.startsWith('contract')" class="qa-contract">
          <contract-detail-dashboard
            :contract="contract"
            :presentation="{ ...presentation, variant: scenario.split('-')[1] }"
            :export-assets="async () => {}"
            :save-dividend-destination="
              async (_id, destination) => ({ destination })
            "
          />
        </div>
        <eric-qa-states v-else-if="scenario === 'eric-qa'" />
        <visual-home v-else-if="scenario.startsWith('home-')" />
        <profile-page v-else-if="scenario === 'profile'" />
        <property-loan-documents
          v-else-if="scenario === 'documents'"
          :reader="async () => files"
          :uploader="upload"
          :remover="remove"
          :proceed-action="async () => {}"
          :help-action="async () => {}"
          can-continue
        />
        <secured-request-wizard
          v-else-if="
            scenario === 'property' ||
            scenario === 'vehicle' ||
            scenario === 'consortium-request'
          "
          :consortium="scenario === 'consortium-request'"
          :type="scenario === 'property' ? 'imovel' : 'automovel'"
          :draft="draft"
          v-model:step="step"
          :profile-loader="profileLoader"
          :model-options="models"
          :key="scenario"
        />
        <loan-offers-screen
          v-else-if="scenario === 'consortium'"
          kind="consortium"
          :reader="async () => offers"
          :submit-offer="async () => ({ succeeded: true })"
          :open-offer="async () => {}"
        />
        <collateral-request-wizard
          v-else-if="scenario === 'collateral'"
          :simulation="{
            id: 'qa-quote',
            amount: 50000,
            currency: 'BRL',
            installments: 60,
            totalAmount: 66000,
            installmentAmount: 1100,
            monthlyInterestRate: 1.2,
            profitDistributionPercent: 10,
            profitDistributionAmount: 500,
          }"
          :submit-simulation="async () => ({ succeeded: true })"
        /> </q-page></q-page-container
  ></q-layout>
</template>
<script setup>
import { ref, reactive, watch, onScopeDispose } from "vue";
import { Dark } from "quasar";
Dark.set(true);
import { installVisualAdapter } from "./visualFixtures";
import VisualHome from "./VisualHome.vue";
import EricQaStates from "./EricQaStates.vue";
import ProfilePage from "src/system/pages/Config/ProfilePage.vue";
const restoreAdapter = installVisualAdapter({ phoneVerification: true });
onScopeDispose(restoreAdapter);
import NavbarLayout from "src/system/layouts/NavbarLayout.vue";
import ContractDetailDashboard from "src/system/components/contract/ContractDetailDashboard.vue";
import PropertyLoanDocuments from "src/system/components/loan/PropertyLoanDocuments.vue";
import SecuredRequestWizard from "src/system/components/loan/SecuredRequestWizard.vue";
import LoanOffersScreen from "src/system/components/loan/LoanOffersScreen.vue";
import CollateralRequestWizard from "src/system/components/loan/CollateralRequestWizard.vue";
import { newSecuredDraft } from "src/services/loanRequestDraft";
const scenarios = [
  "eric-qa",
  "contract-standard",
  "contract-grouped",
  "contract-app",
  "home-grey",
  "home-blue",
  "profile",
  "documents",
  "property",
  "vehicle",
  "consortium",
  "consortium-request",
  "collateral",
];
const scenario = ref("contract-standard"),
  step = ref(0),
  draft = reactive(newSecuredDraft());
watch(scenario, () => {
  step.value = 0;
});
const models = [
  {
    id: "qa-sedan",
    label: "Sedã demonstrativo · 2024",
    fipeValue: 120000,
    currency: "BRL",
    fipeReference: "Novembro/2026",
  },
];
const available = (value) => ({ value, status: "Available" });
const contract = {
  id: "visual-only",
  name: "Nome do Contrato XPTO 2024 - 2030",
  currency: { isoCode: "BRL", name: "Real" },
  myParticipation: { baseAmount: 482791, linkedAtUtc: "2024-02-23" },
  entryValue: available(482791),
  currentPosition: available(482791),
  startDate: "2024-01-01",
  expectedEndDate: "2030-12-31",
};
const data = Array.from({ length: 20 }, (_, i) => ({
  x: Date.UTC(2025, i, 1),
  y: 1000 + i * 125 + (i % 3) * 140,
}));
const series = [{ name: "Contrato", data }];
const composition = [
  { label: "Estados Unidos", value: 60 },
  { label: "Brasil", value: 25 },
  { label: "Europa", value: 15 },
];
const presentation = {
  overview: {
    nextAmount: 2191.21,
    nextDate: "2026-12-01",
    income12: 35000,
    income12Percent: 2.1,
    appliedConversion: "USD 81.049,32",
    incomeConversion: "USD 5.876,55",
  },
  performance: {
    absolute: series,
    percent: series,
    comparison: {
      absolute: [
        { name: "S&P 500", data: data.map((p) => ({ ...p, y: p.y * 0.8 })) },
      ],
      percent: series,
    },
  },
  distribution: {
    markets: [composition, composition],
    currencies: [composition, composition],
    allocation: composition,
    bars: {
      categories: ["USA", "BR", "EU"],
      series: [{ name: "Alocação", data: [60, 25, 15] }],
    },
  },
  dividends: { absolute: series, percent: series, destination: "Deposit" },
  contributions: {
    series,
    participants: [
      {
        id: "qa1",
        name: "Cliente demonstrativo",
        total: 50000,
        returnPercent: 15,
        lastAmount: 10000,
        lastDate: "2026-11-01",
        entryDate: "2025-01-01",
        level: 3,
        strategyId: "QA001",
        customerSince: "2024-01-01",
      },
    ],
    history: [
      {
        id: "a1",
        name: "Cliente demonstrativo",
        amount: 10000,
        originLabel: "BRL · 1,00",
        date: "2026-11-01",
      },
    ],
  },
  operations: Array.from({ length: 12 }, (_, i) => ({
    id: `op-${i}`,
    paridade: i % 2 ? "EUR/USD Short" : "EUR/USD Long",
    instrumento: "Forex",
    preco_entrada: "1,0865",
    preco_saida: "1,0912",
    quantidade: "100",
    tipo_operacao: "Intraday",
    relacao_pl: i % 2 ? "-1,20%" : "+2,30%",
    custos_operacao: "R$ 15,00",
    data_hora_operacao: "25/11/2026 10:30",
  })),
  assets: Array.from({ length: 16 }, (_, i) => ({
    id: String(i),
    exchange: "B3",
    name: "Ativo demonstrativo " + (i + 1),
    symbol: "QA" + i,
  })),
  accumulatedProfit: 18950.92,
};
const profileLoader = {
  summary: async () => ({
    displayName: "Cliente fictício QA",
    personalDetails: { maritalStatus: "Married" },
  }),
  professional: async () => ({ occupation: "Empresário" }),
  financial: async () => ({
    currencyCode: "BRL",
    individualMonthlyIncome: 20000,
    householdMonthlyIncome: 31000,
    declaredNetWorth: 510000,
  }),
  catalog: async () => ({}),
};
const files = reactive([
  { id: "qa-1", name: "frente-ficticia.png", group: "identification" },
  { id: "qa-2", name: "verso-ficticio.png", group: "identification" },
]);
const upload = async (group, file) => {
  const row = { id: crypto.randomUUID(), name: file.name, group };
  files.push(row);
  return row;
};
const remove = async (file) => {
  const i = files.findIndex((f) => f.id === file.id);
  if (i >= 0) files.splice(i, 1);
  return { removed: true };
};
const offers = Array.from({ length: 7 }, (_, i) => ({
  id: "visual-" + i,
  name: "Oferta demonstrativa",
  bankName: "Instituição QA",
  status: "Received",
  currency: "BRL",
  amount: 400000 + i * 10000,
  installments: 178,
  installmentAmount: 1813.33,
  adminRate: 0.0878,
  embeddedBidPercent: 15,
  canSelect: true,
  featured: i < 3,
}));
</script>
<style scoped>
.qa-controls {
  padding: 12px 48px;
  display: flex;
  gap: 24px;
  background: #102735;
  font:
    14px Inter,
    sans-serif;
}
.qa-controls select {
  color: white;
  background: #142a38;
  border: 1px solid #aaa;
}
.qa-contract {
  padding: 24px 48px;
}
.qa-controls strong {
  font-size: 12px;
}
</style>
