import { Loading } from "quasar";
import { createRegistrationLoading } from "./registrationLoadingState.js";
const group = "registration-transition";
export const beginRegistrationLoading = createRegistrationLoading(
  (message) =>
    Loading.show({
      group,
      message,
      delay: 150,
      spinnerSize: 48,
      spinnerColor: "primary",
      messageColor: "white",
      backgroundColor: "dark",
    }),
  () => Loading.hide(group),
);
