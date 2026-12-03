import { beginRegistrationLoading } from "src/services/registrationLoading";
import { registrationFailure } from "src/services/registrationFailure";
import { getOnboardingConsents } from "src/services/registrationConsents";
import { currentProfilePatch } from "src/services/profileEdit";
import {
  pepFromProfile,
  pepPayload,
  pepErrors,
} from "src/services/registrationPep";
import {
  onboardingConsentPayload,
  confirmedOnboardingSubmission,
} from "src/services/registrationConsentRules";
import { useUserStore } from "src/stores/user";
import { clearRegistrationStep } from "src/services/registrationResume";
import {
  hydrateRegistrationDocuments,
  restoreRegistrationUploadMode,
  canReuseRegistrationDocument,
  assertRegistrationDocumentNumber,
  rememberRegistrationDocument,
} from "src/services/registrationDocumentResume";
import { reactive, ref, onMounted, onBeforeUnmount } from "vue";
import { useRouter, useRoute } from "vue-router";
import {
  getClientProfile,
  getClientDocumentOverview,
  getPreferenceCatalog,
  getClientProfessionalProfile,
  getClientFinancialProfile,
  getClientTrustedContacts,
  getClientTrustedContactDeclaration,
  listClientDocumentTypes,
  getClientDocumentDataDefinition,
} from "src/services/clientProfileService";
import { getOnboardingStatus } from "src/services/clientAccountService";
import {
  captureClientSession,
  isClientSessionCurrent,
  assertClientSessionCurrent,
} from "src/services/clientApi";
import {
  registrationWrite,
  registrationUpload,
  resetRegistrationUploads,
} from "src/services/registrationTransport";
import {
  personalRegistrationPatch,
  addressRegistrationPatch,
  registrationAddressValues,
  professionalRegistrationPayload,
  financialRegistrationPayload,
  contactRegistrationPayload,
  registrationCatalog,
  registrationRegionOptions,
  documentRegistrationPayload,
  registrationDocumentCountryId,
  displayRegistrationDate,
  displayRegistrationAmount,
} from "src/services/registrationIntegration";
import { personalPreviewDraft } from "src/system/pages/registration/registrationPersonalPreviewState";
import {
  documentDrafts,
  activeDocumentVariant,
} from "src/system/pages/registration/registrationDocumentState";
import { employmentDraft } from "src/system/pages/registration/registrationEmploymentState";
import { trustedContactsDraft } from "src/system/pages/registration/registrationTrustedContactsState";
import { newRegistrationPersonal } from "src/services/registrationPersonal";
import { newRegistrationEmployment } from "src/services/registrationEmployment";
import { newRegistrationTrustedContacts } from "src/services/registrationTrustedContacts";
import { newRegistrationDocuments } from "src/services/registrationDocuments";
export const registrationContext = reactive({
  email: "",
  residence: "",
  accountEmail: "",
  catalog: {},
  profile: null,
  status: null,
  consents: null,
  notices: {},
  readErrors: {},
});
export const registrationCredentials = { password: "" };
let owner = null;
let ownerSession = null;
const hydrated = new Set();
const optionalProfile = async (read) => {
  try {
    return await read();
  } catch (error) {
    if (error.response?.status === 404) return null;
    throw error;
  }
};
// A first address is entered on this step, but document reads may require it.
// Only this explicit prerequisite may be deferred; other failures remain errors.
const documentReadNeedsProfile = (error) => {
  if (error?.response?.status !== 403) return false;
  const body = error.response.data;
  return (
    body?.data?.blockingCode === "ProfileIncomplete" ||
    body?.blockingCode === "ProfileIncomplete" ||
    body?.errors?.some((item) => item.code === "ProfileIncomplete")
  );
};
const message = (error) => {
  const status = error?.response?.status;
  if (status === 401) return "Entre na sua conta para continuar o cadastro.";
  if (status === 403)
    return "Esta operação não está disponível para sua conta. Seus dados foram mantidos; entre em contato com seu assessor.";
  if (
    error?.response?.data?.errors?.some(
      (item) => item.code === "onboarding.profile_locked_under_review",
    )
  )
    return "Seu cadastro está em análise. Aguarde a validação do documento de identificação para editar.";
  if (status === 409)
    return "Os dados ou requisitos mudaram. Confira a etapa e tente novamente.";
  if (status === 429)
    return "Muitas tentativas. Aguarde antes de tentar novamente.";
  if (status)
    return "Não foi possível salvar esta parte do cadastro. Os dados digitados foram mantidos; tente Continuar novamente.";
  return (
    error?.message || "Não foi possível carregar o cadastro. Tente novamente."
  );
};
export function useRegistrationFlow(step) {
  const router = useRouter(),
    route = useRoute(),
    busy = ref(false),
    ready = ref(false),
    revision = ref(0),
    catalog = ref({}),
    documentCatalog = ref({});
  let active = true;
  const loadingOperations = new Set();
  const startLoading = (text, priority = 0) => {
    const stop = beginRegistrationLoading(text, priority);
    const finish = () => {
      stop();
      loadingOperations.delete(finish);
    };
    loadingOperations.add(finish);
    return finish;
  };
  const completedProfessionalWrites = new Map();
  onBeforeUnmount(() => {
    active = false;
    for (const finish of [...loadingOperations]) finish();
  });
  const notify = (text) => {
    if (active) registrationContext.notices[step] = text;
  };
  const variantFor = (iso) =>
    ({
      BR: "br",
      US: "us-ca",
      CA: "us-ca",
      PT: "europe",
      JP: "jp",
      CN: "cn",
      AU: "au",
    })[iso] || null;
  const load = async () => {
    const session = captureClientSession();
    const profile = await getClientProfile();
    if (!profile?.customerId)
      throw new Error(
        "Seu perfil de cliente ainda não está disponível. Entre novamente ou tente mais tarde.",
      );
    assertClientSessionCurrent(session);
    if (!active) return;
    if (owner !== profile.customerId || !isClientSessionCurrent(ownerSession)) {
      owner = profile.customerId;
      ownerSession = session;
      hydrated.clear();
      resetRegistrationUploads();
      personalPreviewDraft.value = newRegistrationPersonal();
      employmentDraft.value = newRegistrationEmployment();
      trustedContactsDraft.value = newRegistrationTrustedContacts();
      for (const key of Object.keys(documentDrafts)) delete documentDrafts[key];
      activeDocumentVariant.value = null;
      registrationContext.notices = {};
      registrationContext.readErrors = {};
      registrationContext.consents = null;
    }
    registrationContext.profile = profile;
    const email = profile.contacts?.find(
      (c) => c.kind === "Email" && c.isPrimary,
    )?.value;
    if (email) registrationContext.email = email;
    const requests = [getPreferenceCatalog(), getOnboardingStatus()];
    if (step === 4 || step === 5 || step === 7)
      requests.push(
        optionalProfile(getClientProfessionalProfile),
        optionalProfile(getClientFinancialProfile),
      );
    if (step === 6 || step === 7)
      requests.push(
        getClientTrustedContacts(),
        getClientTrustedContactDeclaration(),
      );
    if (step === 7)
      requests.push(
        getOnboardingConsents(profile.preferences?.languageCode || "pt-BR"),
      );
    const documentOverviewIndex =
      step === 5 ? requests.push(getClientDocumentOverview()) - 1 : -1;
    const results = await Promise.allSettled(requests);
    assertClientSessionCurrent(session);
    if (!active) return;
    if (step === 7)
      registrationContext.consents =
        results.at(-1).status === "fulfilled" ? results.at(-1).value : null;
    const base =
      results[0].status === "fulfilled" ? results[0].value || {} : {};
    registrationContext.status =
      results[1].status === "fulfilled" ? results[1].value : null;
    if (registrationContext.status?.submission?.profileEditingLocked) {
      notify(
        "Seu cadastro foi enviado e está em análise. Aguarde a validação do documento de identificação para editar.",
      );
      if (
        confirmedOnboardingSubmission(registrationContext.status.submission)
      ) {
        await router.replace("/cadastro/enviado");
        return;
      }
      if (step !== 7) {
        await router.replace("/cadastro/etapa-7");
        return;
      }
    }
    const professional =
      (step === 4 || step === 5 || step === 7) &&
      results[2]?.status === "fulfilled"
        ? results[2].value
        : null;
    catalog.value = registrationCatalog(base, profile, professional);
    registrationContext.catalog = catalog.value;
    if (!hydrated.has(3)) {
      personalPreviewDraft.value = newRegistrationPersonal({
        birthDate: displayRegistrationDate(profile.birthDate),
        ...profile.personalDetails,
        nationalities: profile.personalDetails?.nationalityCountryIds?.length
          ? [...profile.personalDetails.nationalityCountryIds]
          : [null],
        birthCountry: profile.personalDetails?.birthCountryId ?? null,
      });
      hydrated.add(3);
    }
    const variant =
      route.params.variant ||
      variantFor(profile.preferences?.countryIsoCode) ||
      activeDocumentVariant.value;
    if (variant) {
      activeDocumentVariant.value = variant;
      if (!documentDrafts[variant]) {
        const draft = newRegistrationDocuments(variant),
          address = profile.addresses?.find(
            (a) => a.kind === "Residential" && a.isPrimary,
          );
        if (address)
          Object.assign(
            draft.values,
            registrationAddressValues(address, variant),
          );
        draft.parents = [
          { name: profile.personalDetails?.motherName || "", absent: false },
          { name: profile.personalDetails?.fatherName || "", absent: false },
        ];
        documentDrafts[variant] = draft;
      }
      if (!hydrated.has(`documents:${variant}`)) {
        hydrateRegistrationDocuments(
          documentDrafts[variant],
          profile,
          variant,
          catalog.value.countries,
        );
        hydrated.add(`documents:${variant}`);
      }
      if (step === 5 && !hydrated.has(`document-mode:${variant}`)) {
        const result = results[documentOverviewIndex];
        if (result?.status === "fulfilled") {
          restoreRegistrationUploadMode(documentDrafts[variant], result.value);
          hydrated.add(`document-mode:${variant}`);
        } else if (!documentReadNeedsProfile(result?.reason)) {
          throw (
            result?.reason ||
            new Error(
              "Não foi possível conferir os arquivos já enviados. Tente novamente.",
            )
          );
        }
      }
      documentCatalog.value = {
        region: registrationRegionOptions(
          variant,
          documentDrafts[variant].values.region,
          profile.preferences?.countryIsoCode,
        ),
        issuerRegion: registrationRegionOptions(
          variant,
          documentDrafts[variant].details[documentDrafts[variant].type]
            ?.issuerRegion,
          profile.preferences?.countryIsoCode,
        ),
        issuerCountry: catalog.value.countries,
      };
      catalog.value.regions = documentCatalog.value.region;
    }
    if (!hydrated.has("registration-preferences")) {
      Object.assign(
        employmentDraft.value,
        pepFromProfile(profile.personalDetails),
      );
      for (const key of ["primaryCurrencyCode", "secondaryCurrencyCode"])
        employmentDraft.value[key] = profile.preferences?.[key] ?? null;
      hydrated.add("registration-preferences");
    }
    const readErrors = {};
    if (step === 4 || step === 5 || step === 7) {
      const professionalResult = results[2],
        financialResult = results[3];
      // Hydrate independent reads only on success. A failed read must never
      // erase a draft or turn unavailable server data into an empty profile.
      if (professionalResult.status === "fulfilled") {
        if (!hydrated.has("professional")) {
          employmentDraft.value.occupation = professional?.occupation ?? "";
          employmentDraft.value.employerName = professional?.employerName ?? "";
          hydrated.add("professional");
        }
      } else readErrors.professional = true;
      if (financialResult.status === "fulfilled") {
        if (!hydrated.has("financial")) {
          const f = financialResult.value;
          for (const key of [
            "individualMonthlyIncome",
            "householdMonthlyIncome",
            "declaredNetWorth",
          ])
            employmentDraft.value[key] = displayRegistrationAmount(f?.[key]);
          hydrated.add("financial");
        }
      } else readErrors.financial = true;
    }
    if (step === 6 || step === 7) {
      const result = results[step === 7 ? 4 : 2],
        declaration = results[step === 7 ? 5 : 3];
      if (result.status === "fulfilled" && declaration.status === "fulfilled") {
        if (!hydrated.has(6)) {
          const contacts = result.value || [];
          trustedContactsDraft.value = {
            noContact:
              declaration.value?.hasNoTrustedContact === true &&
              !contacts.length,
            contacts: contacts.length
              ? contacts.map((c) => ({
                  id: c.id,
                  name: c.name,
                  phoneNumber: c.phoneNumber,
                }))
              : [{ name: "", phoneNumber: "" }],
          };
          hydrated.add(6);
        }
      } else readErrors.contacts = true;
    }
    const hadReadErrors =
      Object.keys(registrationContext.readErrors).length > 0;
    registrationContext.readErrors = readErrors;
    const failures = [
      readErrors.professional && "atividade trabalhista",
      readErrors.financial && "dados financeiros",
      readErrors.contacts && "contatos de confiança",
    ].filter(Boolean);
    if (failures.length) {
      const text = `Não foi possível consultar: ${failures.join(", ")}. Os rascunhos foram mantidos. Recarregue para tentar novamente.`;
      if (step !== 7) throw new Error(text);
      notify(text);
    } else if (hadReadErrors) notify("");
    if (step === 5 && (!professional || !results[3]?.value)) {
      await router.replace("/cadastro/etapa-4");
      return;
    }
    ready.value = true;
    revision.value++;
  };
  const save = async (confirmation) => {
    if (busy.value) return;
    busy.value = true;
    const finishLoading = startLoading(
      step === 7 ? "Enviando cadastro…" : "Salvando seus dados…",
      1,
    );
    notify("");
    try {
      if (!ready.value) await load();
      const session = captureClientSession();
      const [profile, status] = await Promise.all([
        getClientProfile(),
        getOnboardingStatus(),
      ]);
      assertClientSessionCurrent(session);
      if (profile.customerId !== owner || !isClientSessionCurrent(ownerSession))
        throw new Error(
          "A sessão mudou. Recarregue para continuar com os dados salvos da sua conta.",
        );
      assertClientSessionCurrent(session);
      if (!active) return;
      if (step !== 7 && status?.submission?.profileEditingLocked)
        throw new Error(
          "Seu cadastro está em análise. Aguarde a validação do documento de identificação para editar.",
        );
      const write = async (...args) => {
        assertClientSessionCurrent(session);
        return registrationWrite(...args);
      };
      if (step === 3) {
        const iso = {
          br: "BR",
          us: "US",
          ca: "CA",
          jp: "JP",
          cn: "CN",
          au: "AU",
        }[registrationContext.residence];
        const email = profile.contacts?.find(
          (c) => c.kind === "Email" && c.isPrimary,
        )?.value;
        if (
          registrationContext.accountEmail === email &&
          iso &&
          !profile.preferences?.countryId
        ) {
          const country = catalog.value.countries?.find(
              (c) => c.isoCode === iso,
            ),
            preferences = profile.preferences;
          if (country && preferences)
            await write("patch", "/api/v1/client/profile/preferences", {
              ...Object.fromEntries(
                [
                  "primaryCurrencyCode",
                  "secondaryCurrencyCode",
                  "languageCode",
                  "timeZoneId",
                  "theme",
                ].map((k) => [k, preferences[k]]),
              ),
              countryId: country.value,
            });
        }
        await write(
          "patch",
          "/api/v1/client/profile",
          personalRegistrationPatch(profile, personalPreviewDraft.value),
        );
      }
      if (step === 5) {
        const variant = activeDocumentVariant.value,
          draft = documentDrafts[variant];
        const iso = profile.preferences?.countryIsoCode,
          expected = variantFor(iso);
        if (expected && variant !== expected)
          throw new Error(
            "Esta variação não corresponde ao país da sua conta. Abra a etapa Documento e endereço sem a variação na URL.",
          );
        await write(
          "patch",
          "/api/v1/client/profile",
          addressRegistrationPatch(
            profile,
            draft,
            profile.preferences?.countryId,
            variant,
          ),
        );
        notify("Endereço e filiação salvos. Conferindo os documentos.");
        if (!hydrated.has(`document-mode:${variant}`)) {
          const overview = await getClientDocumentOverview();
          assertClientSessionCurrent(session);
          if (!active) return;
          restoreRegistrationUploadMode(draft, overview);
          hydrated.add(`document-mode:${variant}`);
        }
        const types = await listClientDocumentTypes();
        const code =
          draft.type === "Passaporte"
            ? "PASSPORT"
            : variant === "br"
              ? "RG"
              : null;
        const type = types.find(
          (t) =>
            t.code === code ||
            (draft.type === "Passaporte" && t.code === "PASSAPORTE"),
        );
        const saveDocument = async (documentType, attachments = []) => {
          if (documentType.code !== "CPF")
            assertRegistrationDocumentNumber(draft);
          const documentCountryId = registrationDocumentCountryId(
            draft,
            profile.preferences.countryId,
            documentType.code,
          );
          const documentCountryIso = catalog.value.countries.find(
            (country) => country.value === documentCountryId,
          )?.isoCode;
          const definition = await getClientDocumentDataDefinition(
            documentType.id,
            documentCountryId,
          );
          const payload = documentRegistrationPayload(
            definition,
            draft,
            variant,
          );
          for (const [index, file] of attachments.entries()) {
            assertClientSessionCurrent(session);
            const upload = await registrationUpload(
              file,
              {
                documentTypeId: documentType.id,
                countryId: documentCountryId,
                issuedOn: payload.issuedOn,
                expiresOn: payload.expiresOn,
                metadata: {
                  ...payload.data,
                  uploadMode:
                    draft.type === "Passaporte"
                      ? "SingleFile"
                      : draft.uploadMode || "FrontBack",
                },
                ...(draft.type !== "Passaporte" &&
                draft.uploadMode !== "SingleFile"
                  ? { side: index === 0 ? "Front" : "Back" }
                  : { side: "Complete" }),
              },
              profile.customerId,
            );
            if (!upload?.id)
              throw new Error(
                "O envio do arquivo não retornou identificação. Tente novamente.",
              );
            payload.evidenceDocumentIds.push(upload.id);
          }
          const existing = profile.identificationDocuments?.documents?.find(
            (d) =>
              d.documentTypeId === documentType.id &&
              d.source === "ProvidedDocument" &&
              d.status === "Active" &&
              d.countryIsoCode === documentCountryIso,
          );
          let result;
          if (existing?.documentId) {
            const update = {
              issuedOn: payload.issuedOn,
              expiresOn: payload.expiresOn,
              data: payload.data,
              evidenceDocumentIds: payload.evidenceDocumentIds,
            };
            result = await write(
              "put",
              `/api/v1/client/profile/provided-documents/${existing.documentId}`,
              update,
            );
          } else
            result = await write(
              "post",
              "/api/v1/client/profile/provided-documents",
              payload,
            );
          if (attachments.length)
            rememberRegistrationDocument(
              draft,
              existing?.documentId || result?.id,
              documentType.id,
              attachments.length,
            );
        };
        if (variant === "br" && draft.values.taxNumber) {
          const cpf = types.find((t) => t.code === "CPF");
          if (cpf) await saveDocument(cpf);
        }
        if (!type)
          throw new Error(
            "Endereço salvo. Este tipo de documento ainda não está disponível para envio. Entre em contato com seu assessor.",
          );
        const sides =
            draft.type === "Passaporte"
              ? ["passport"]
              : draft.uploadMode === "SingleFile"
                ? ["complete"]
                : ["front", "back"],
          attachments = sides.map(
            (side) => draft.files[`${draft.type}:${side}`],
          );
        const reuse = canReuseRegistrationDocument(draft, profile, variant);
        if (!reuse && attachments.some((f) => !f))
          throw new Error(
            "Endereço salvo. Selecione os arquivos do documento para concluir esta etapa.",
          );
        if (!reuse) await saveDocument(type, attachments);
      }
      if (step === 4) {
        const errors = pepErrors(employmentDraft.value);
        if (Object.keys(errors).length)
          throw new Error(Object.values(errors)[0]);
        const [professional, financial] = await Promise.all([
          optionalProfile(getClientProfessionalProfile),
          optionalProfile(getClientFinancialProfile),
        ]);
        const today = new Date().toISOString().slice(0, 10),
          draft = employmentDraft.value;
        const p = professionalRegistrationPayload(professional, draft, today),
          f = financialRegistrationPayload(financial, draft, today);
        const savePart = async (method, path, body) => {
          const signature = JSON.stringify([
            session.version,
            profile.customerId,
            body,
          ]);
          if (completedProfessionalWrites.get(path) === signature) return;
          await write(method, path, body);
          completedProfessionalWrites.set(path, signature);
        };
        const outcomes = await Promise.allSettled([
          savePart("put", "/api/v1/client/profile/professional-profile", p),
          savePart("put", "/api/v1/client/profile/financial-profile", f),
        ]);
        const failure = outcomes.find((result) => result.status === "rejected");
        if (failure) throw failure.reason;
        const patch = currentProfilePatch(profile);
        patch.personalDetails = {
          gender: null,
          maritalStatus: null,
          nationality: null,
          birthCity: null,
          birthState: null,
          motherName: null,
          fatherName: null,
          ...patch.personalDetails,
          ...pepPayload(draft),
        };
        await savePart("patch", "/api/v1/client/profile", patch);
      }

      if (step === 6) {
        const current = await getClientTrustedContacts(),
          draft = trustedContactsDraft.value;
        if (draft.noContact) {
          if (current.length)
            throw new Error(
              "Você já possui contatos cadastrados. Eles foram mantidos. Revise os contatos antes de continuar.",
            );
          await write(
            "put",
            "/api/v1/client/profile/trusted-contacts/declaration",
            { hasNoTrustedContact: true },
          );
        } else {
          const contacts = draft.contacts.filter(
            (c) => c.name?.trim() || c.phoneNumber?.trim(),
          );
          // Validate all writes first; never save the first contact and then discover a missing relationship.
          const writes = contacts.map((c) => ({
            draft: c,
            payload: contactRegistrationPayload(
              current.find((old) => old.id === c.id),
              c,
            ),
          }));
          for (const { draft: c, payload } of writes) {
            assertClientSessionCurrent(session);
            const result = await write(
              c.id ? "put" : "post",
              `/api/v1/client/profile/trusted-contacts${c.id ? `/${encodeURIComponent(c.id)}` : ""}`,
              payload,
            );
            assertClientSessionCurrent(session);
            if (!c.id) {
              if (!result?.id)
                throw new Error(
                  "Não foi possível confirmar o contato salvo. Tente novamente.",
                );
              c.id = result.id;
            }
          }
        }
      }
      if (step === 7) {
        if (
          confirmedOnboardingSubmission(status?.submission) &&
          status.submission.profileEditingLocked
        ) {
          await router.push("/cadastro/enviado");
          return;
        }
        if (confirmation?.truthfulnessConfirmed !== true)
          throw new Error("Confirme as informações antes de enviar.");
        const requirements = await getOnboardingConsents(
          profile.preferences?.languageCode || "pt-BR",
        );
        assertClientSessionCurrent(session);
        if (!active) return;
        registrationContext.consents = requirements;
        const consentPayload = onboardingConsentPayload(
          requirements,
          confirmation.consentAcceptance,
        );
        if (consentPayload) {
          const updated = await write(
            "post",
            "/api/v1/client/consents/decisions",
            consentPayload,
          );
          assertClientSessionCurrent(session);
          if (!active) return;
          registrationContext.consents = updated;
          if (onboardingConsentPayload(updated, null))
            throw new Error("Não foi possível confirmar o aceite dos termos.");
        }
        const submission = await write(
          "post",
          "/api/v1/client/onboarding/submit",
          { truthfulnessConfirmed: true },
        );
        assertClientSessionCurrent(session);
        if (!active) return;
        registrationContext.status = {
          ...registrationContext.status,
          submission,
        };
        if (!confirmedOnboardingSubmission(submission))
          throw new Error(
            "Não foi possível confirmar o envio. Recarregue a etapa para consultar o cadastro.",
          );
        clearRegistrationStep(useUserStore().data?.id);
        notify("Cadastro enviado para análise.");
        await router.push("/cadastro/enviado");
        return;
      }
      assertClientSessionCurrent(session);
      if (!active) return;
      await router.push(
        route.query.review === "1"
          ? "/cadastro/etapa-7"
          : `/cadastro/etapa-${step + 1}`,
      );
    } catch (error) {
      console.warn(
        "registration.failure",
        JSON.stringify(registrationFailure(error, step)),
      );
      notify(message(error));
    } finally {
      busy.value = false;
      finishLoading();
    }
  };
  onMounted(async () => {
    busy.value = true;
    const finishLoading = startLoading("Carregando seus dados…");
    try {
      await load();
    } catch (error) {
      console.warn(
        "registration.failure",
        JSON.stringify(registrationFailure(error, step)),
      );
      notify(message(error));
    } finally {
      busy.value = false;
      finishLoading();
    }
  });
  return { busy, ready, revision, catalog, documentCatalog, save };
}
