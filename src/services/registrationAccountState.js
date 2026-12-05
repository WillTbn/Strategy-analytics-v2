import { reactive } from "vue";
import { newRegistrationAccount } from "./registrationSteps.js";

// Keep the account form while navigating back from confirmation in this tab.
// Credentials are cleared by the form on unmount; nothing is persisted to storage.
export const registrationAccountDraft = reactive(newRegistrationAccount());
