<template>
  <div class="bank-accounts-layout">
    <q-card class="tool">
      <q-card-section class="row items-center justify-between">
        <div>
          <div class="text-subtitle1 text-weight-bold">Contas bancárias</div>
          <div class="text-caption text-grey-5">
            Seus dados bancários são sempre exibidos de forma mascarada.
          </div>
        </div>
      </q-card-section>
      <q-separator dark />
      <q-card-section>
        <q-banner v-if="error" rounded class="bg-red-9 text-white q-mb-md"
          >{{ error
          }}<template #action
            ><q-btn
              flat
              color="white"
              label="Tentar novamente"
              @click="load" /></template
        ></q-banner>
        <div v-if="loading" class="row justify-center q-pa-xl">
          <q-spinner color="primary" size="36px" />
        </div>
        <div
          v-else-if="!error && !accounts.length"
          class="empty-state q-pa-xl text-center text-grey-5"
        >
          <q-icon name="account_balance" size="36px" />
          <div class="q-mt-sm">Nenhuma conta bancária cadastrada.</div>
        </div>
        <q-list v-else-if="!error" class="bank-account-list">
          <q-item
            v-for="account in accounts"
            :key="account.id"
            class="bank-account-row"
          >
            <q-item-section avatar
              ><q-icon
                color="primary"
                size="32px"
                name="img:/system/icons/profile/bank.svg"
            /></q-item-section>
            <q-item-section
              ><q-item-label
                >{{ bankName(account.bankId) }}
                <q-badge v-if="account.currencyIsoCode" outline>{{
                  currencyBadge(account.currencyIsoCode)
                }}</q-badge></q-item-label
              ><q-item-label caption
                >Ag. {{ account.branch || "—" }} · Conta
                {{ account.accountNumberMasked || "mascarada" }}</q-item-label
              ><q-item-label caption v-if="account.pixKeyMasked"
                >Pix {{ account.pixKeyMasked }}</q-item-label
              ></q-item-section
            >
            <q-item-section side
              ><div class="row items-center q-gutter-xs">
                <q-badge
                  v-if="account.isPrimary"
                  outline
                  color="primary"
                  label="Principal"
                /><q-btn
                  flat
                  round
                  dense
                  icon="edit"
                  color="primary"
                  aria-label="Editar conta"
                  :disable="loading || saving || formDialog"
                  @click="openEdit(account)"
                /></div
            ></q-item-section>
          </q-item>
        </q-list>
      </q-card-section>
      <q-form
        v-if="formDialog"
        ref="formRef"
        class="form-card bank-inline-form q-mt-lg"
        @submit.prevent="save"
      >
        <label-form text-label="Banco"
          ><q-select
            :disable="saving"
            v-model="form.bankId"
            :options="bankOptions"
            emit-value
            map-options
            outlined
            dense
            :rules="requiredRules"
            aria-label="Banco"
        /></label-form>
        <label-form text-label="Agência"
          ><q-input
            :disable="saving"
            v-model.trim="form.branch"
            outlined
            dense
            :rules="branchRules"
            maxlength="4"
            inputmode="numeric"
            aria-label="Agência"
        /></label-form>
        <label-form text-label="Conta Corrente"
          ><q-input
            :disable="saving"
            v-model.trim="form.accountNumber"
            outlined
            dense
            :placeholder="editingId ? masks.account : ''"
            :hint="
              editingId ? 'Redigite a conta para confirmar a alteração.' : ''
            "
            :rules="accountRules"
            maxlength="14"
            aria-label="Conta Corrente"
        /></label-form>
        <label-form text-label="Moeda"
          ><q-select
            v-model="form.currencyId"
            :options="currencyOptions"
            emit-value
            map-options
            clearable
            outlined
            dense
            :loading="currencyLoading"
            :disable="saving || currencyLoading || !!currencyError"
            aria-label="Moeda da conta"
            placeholder="Sem moeda definida"
        /></label-form>
        <div v-if="currencyError" role="alert" class="col-12">
          {{ currencyError
          }}<q-btn
            flat
            dense
            no-caps
            label="Tentar novamente"
            @click="loadCurrencies"
          />
        </div>
        <label-form text-label="Chave PIX"
          ><q-input
            :disable="saving"
            v-model.trim="form.pixKey"
            outlined
            dense
            :placeholder="editingId ? masks.pix : ''"
            :hint="
              editingId && masks.pix !== 'Não informado'
                ? 'Redigite a chave PIX para confirmar a alteração.'
                : ''
            "
            aria-label="Chave PIX"
        /></label-form>
        <q-toggle
          :disable="saving"
          v-model="form.isPrimary"
          label="Principal?"
          size="32px"
        />
        <q-btn
          type="submit"
          unelevated
          color="primary"
          icon="check"
          aria-label="Confirmar conta"
          :loading="saving"
        />
        <q-btn
          flat
          dense
          icon="delete_outline"
          color="negative"
          :aria-label="
            editingId ? 'Arquivar conta em edição' : 'Descartar nova conta'
          "
          :disable="saving"
          @click="discardBankForm"
        />
      </q-form>
      <div class="q-mt-md">
        <q-btn
          flat
          dense
          color="primary"
          icon="add"
          label="Adicionar"
          no-caps
          :disable="loading || saving || formDialog || Boolean(error)"
          @click="openCreate"
        />
      </div>
    </q-card>

    <q-dialog v-model="archiveDialog" persistent
      ><q-card class="tool confirm-card"
        ><q-card-section
          ><div class="text-subtitle1 text-weight-bold">Arquivar conta</div>
          <div class="q-mt-sm">
            A conta deixará de ficar disponível para uso. Deseja continuar?
          </div></q-card-section
        ><q-card-actions align="right"
          ><q-btn
            flat
            label="Cancelar"
            no-caps
            :disable="saving"
            @click="archiveDialog = false" /><q-btn
            flat
            color="negative"
            label="Arquivar"
            no-caps
            :loading="saving"
            @click="confirmArchive" /></q-card-actions></q-card
    ></q-dialog>
  </div>
</template>

<script setup>
import { financeGet } from "src/services/financeService";
import { computed, reactive, ref, onScopeDispose } from "vue";
import LabelForm from "src/system/components/form/LabelForm.vue";
import {
  captureClientSession,
  isClientSessionCurrent,
} from "src/services/clientApi";
import useNotify from "src/composables/useNotify";
import { getApiErrorMessage } from "src/services/clientAuthService";
import {
  archiveClientBankAccount,
  createClientBankAccount,
  getClientBankAccount,
  listClientBankAccounts,
  listAllClientBanks,
  updateClientBankAccount,
} from "src/services/clientProfileService";

const props = defineProps({
  startWithCreate: { type: Boolean, default: false },
});
const { successNotify, errorNotify } = useNotify();
const accounts = ref([]),
  banks = ref([]),
  loading = ref(true),
  saving = ref(false),
  error = ref(""),
  formDialog = ref(false),
  archiveDialog = ref(false),
  editingId = ref(null),
  archiveTarget = ref(null),
  formRef = ref(null);
let currencyActive = true;
onScopeDispose(() => {
  currencyActive = false;
});
const currencyOptions = ref([]);
const currencyError = ref("");
const currencyLoading = ref(false);
async function loadCurrencies() {
  currencyLoading.value = true;
  currencyError.value = "";
  try {
    const result = await financeGet("preferences/catalog");
    if (!currencyActive) return;
    currencyOptions.value = (result.data?.currencies || [])
      .filter((c) => c.id && c.isActive !== false)
      .map((c) => ({ value: c.id, label: c.code || c.value || c.isoCode }));
    if (!currencyOptions.value.length) throw Error("Moedas indisponíveis.");
  } catch {
    if (currencyActive)
      currencyError.value = "Não foi possível carregar as moedas.";
  } finally {
    if (currencyActive) currencyLoading.value = false;
  }
}
loadCurrencies();
const currencyBadge = (code) =>
  ({ BRL: "R$ · BRL", USD: "US$ · USD" })[code] || code;
const empty = () => ({
  currencyId: null,
  bankId: null,
  branch: "",
  accountNumber: "",
  accountDigit: null,
  accountType: "Checking",
  pixKey: null,
  pixKeyType: null,
  isPrimary: false,
});
const form = reactive(empty()),
  masks = reactive({ account: "", document: "", pix: "" });
const requiredRules = [
  (v) => Boolean(String(v || "").trim()) || "Campo obrigatório",
];
const branchRules = [
  (value) =>
    /^\d{4}$/.test(String(value || "")) ||
    "Informe uma agência com quatro dígitos.",
];
const accountRules = [
  (value) => {
    const text = String(value || "");
    return (
      (/^\d+(?:-[0-9Xx])?$/.test(text) && text.replace("-", "").length <= 13) ||
      "Informe a conta numérica e, se houver, o dígito (número ou X), com até 13 caracteres."
    );
  },
];
const collection = (v) => (Array.isArray(v) ? v : v?.data || v?.items || []);
const bankOptions = computed(() =>
  banks.value.map((b) => ({
    label: b.code ? `${b.code} — ${b.name}` : b.name,
    value: b.id,
  })),
);
const bankName = (id) =>
  bankOptions.value.find((b) => b.value === id)?.label ||
  "Banco não identificado";

let active = true,
  loadRevision = 0;
const current = (session) => active && isClientSessionCurrent(session);
const actionBlocked = () =>
  saving.value ||
  loading.value ||
  Boolean(error.value) ||
  formDialog.value ||
  archiveDialog.value;
const load = async () => {
  const session = captureClientSession(),
    revision = ++loadRevision;
  const latest = () => current(session) && revision === loadRevision;
  loading.value = true;
  error.value = "";
  accounts.value = [];
  banks.value = [];
  try {
    const [b, a] = await Promise.all([
      listAllClientBanks(),
      listClientBankAccounts({ page: 1, pageSize: 100 }),
    ]);
    if (!latest()) return;
    banks.value = collection(b).filter((x) => x.isActive !== false);
    accounts.value = collection(a).filter(
      (account) => account.status !== "Archived" && !account.archivedAtUtc,
    );
  } catch (e) {
    if (latest())
      error.value = getApiErrorMessage(
        e,
        "Não foi possível carregar suas contas bancárias.",
      );
  } finally {
    if (latest()) loading.value = false;
  }
};
const resetForm = () => {
  Object.assign(form, empty());
  Object.assign(masks, { account: "", document: "", pix: "" });
  editingId.value = null;
  formDialog.value = false;
  formRef.value?.resetValidation?.();
};
const closeForm = () => {
  if (saving.value) return;
  resetForm();
};
const openCreate = () => {
  if (actionBlocked()) return;
  resetForm();
  formDialog.value = true;
};
const openEdit = async (account) => {
  if (actionBlocked()) return;
  const session = captureClientSession();
  saving.value = true;
  resetForm();
  try {
    const d = await getClientBankAccount(account.id);
    if (!current(session)) return;
    editingId.value = account.id;
    Object.assign(form, {
      currencyId: d.currencyId ?? null,
      bankId: d.bankId,
      branch: d.branch,
      accountNumber: "",
      accountDigit: d.accountDigit,
      accountType: d.accountType,
      pixKey: null,
      pixKeyType: d.pixKeyType,
      isPrimary: d.isPrimary,
    });
    Object.assign(masks, {
      account: d.accountNumberMasked || "Mascarada",
      pix: d.pixKeyMasked || "Não informado",
    });
    formDialog.value = true;
  } catch (e) {
    if (current(session))
      errorNotify(getApiErrorMessage(e, "Não foi possível abrir a conta."));
  } finally {
    if (current(session)) saving.value = false;
  }
};
const save = async () => {
  if (saving.value || !formDialog.value || !formRef.value) return;
  const session = captureClientSession();
  saving.value = true;
  try {
    if (!(await formRef.value.validate()) || !current(session)) return;
    const digits = form.accountNumber.match(/^(.+)-([0-9Xx])$/);
    const pix = String(form.pixKey || "").trim();
    if (editingId.value && masks.pix && masks.pix !== "Não informado" && !pix)
      throw new Error("Redigite a chave PIX para preservar os dados da conta.");
    const pixKeyType = !pix
      ? null
      : pix.includes("@")
        ? "Email"
        : /^\+/.test(pix)
          ? "Phone"
          : /^\d{11}$|^\d{14}$/.test(pix.replace(/[^\d]/g, ""))
            ? "Document"
            : "Random";
    const payload = {
      currencyId: form.currencyId ?? null,
      bankId: form.bankId,
      branch: form.branch,
      accountNumber: form.accountNumber,
      accountType: form.accountType,
      isPrimary: form.isPrimary,
      ...(digits ? { accountNumber: digits[1], accountDigit: digits[2] } : {}),
      accountDigit: digits?.[2]?.toUpperCase() || null,
      pixKey: form.pixKey || null,
      pixKeyType,
    };
    if (editingId.value)
      await updateClientBankAccount(editingId.value, payload);
    else await createClientBankAccount(payload);
    if (!current(session)) return;
    successNotify("Conta bancária salva.");
    resetForm();
    await load();
  } catch (e) {
    if (current(session))
      errorNotify(getApiErrorMessage(e, "Não foi possível salvar a conta."));
  } finally {
    if (current(session)) saving.value = false;
  }
};
const discardBankForm = () => {
  const account = accounts.value.find((item) => item.id === editingId.value);
  closeForm();
  if (account) askArchive(account);
};
const askArchive = (a) => {
  if (actionBlocked()) return;
  archiveTarget.value = a;
  archiveDialog.value = true;
};
const confirmArchive = async () => {
  if (saving.value || !archiveDialog.value || !archiveTarget.value) return;
  const session = captureClientSession();
  saving.value = true;
  try {
    await archiveClientBankAccount(archiveTarget.value.id);
    if (!current(session)) return;
    archiveDialog.value = false;
    archiveTarget.value = null;
    successNotify("Conta arquivada.");
    await load();
  } catch (e) {
    if (current(session))
      errorNotify(getApiErrorMessage(e, "Não foi possível arquivar a conta."));
  } finally {
    if (current(session)) saving.value = false;
  }
};
onScopeDispose(() => {
  active = false;
  loadRevision++;
  resetForm();
  accounts.value = [];
  banks.value = [];
  archiveTarget.value = null;
  archiveDialog.value = false;
});
load().then(() => {
  if (props.startWithCreate && active) openCreate();
});
</script>
<style scoped>
.bank-accounts-layout {
  width: 100%;
}
.bank-accounts-layout > .tool > .q-card__section {
  padding: 0;
}
.bank-accounts-layout > .tool > .q-card__section:first-child {
  gap: 16px;
}
.bank-accounts-layout > .tool > .q-separator {
  margin: 24px 0;
}
.bank-accounts-layout .q-item {
  padding: 16px 0;
}
.bank-accounts-layout :deep(.q-item__label) {
  overflow-wrap: anywhere;
}
.form-card {
  width: 100%;
  border-top: 1px solid rgba(255, 255, 255, 0.18);
  padding-top: 16px;
}
.confirm-card {
  width: min(440px, calc(100vw - 32px));
}
.empty-state {
  padding: 24px 0;
}
.form-card :deep(.label-form) {
  align-content: start;
  grid-template-rows: auto 1fr;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr);
}
@media (max-width: 599px) {
  .bank-accounts-layout > .tool {
    padding: 16px;
  }
  .bank-accounts-layout .q-item {
    flex-wrap: wrap;
  }
  .bank-accounts-layout .q-item__section--side:last-child {
    flex-basis: 100%;
    padding-left: 56px;
    margin-top: 8px;
    align-items: flex-start;
  }
}
.bank-account-list {
  display: grid;
  gap: 16px;
}
.bank-accounts-layout .bank-account-row {
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 8px;
  padding: 16px;
}
.form-card :deep(.q-card__section) {
  padding: 16px 0;
}

.bank-inline-form {
  display: grid;
  grid-template-columns:
    minmax(200px, 1.4fr) repeat(4, minmax(120px, 1fr))
    auto 32px 32px;
  align-items: start;
  gap: 16px;
  width: 100%;
  padding: 0;
}
.bank-inline-form > .q-toggle,
.bank-inline-form > .q-btn {
  margin-top: 26px;
}
.bank-inline-form > .q-btn {
  width: 32px;
  height: 32px;
  min-height: 32px;
  border-radius: 4px;
  padding: 0;
}
@media (max-width: 1100px) {
  .bank-inline-form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .bank-inline-form > .q-toggle,
  .bank-inline-form > .q-btn {
    margin-top: 0;
  }
}
@media (max-width: 599px) {
  .bank-inline-form {
    grid-template-columns: 1fr;
  }
  .bank-inline-form > .q-btn {
    justify-self: end;
  }
}
</style>
