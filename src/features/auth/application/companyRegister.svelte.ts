// State and submit logic of both company steps: the registration form, then (from the emailed
// link) setting the password.
import { locale } from "../../../shared/i18n/locale.svelte";
import { emptyCompanyForm, mailLang, type CompanyRegisterInput } from "../domain/auth";
import { registerCompany, verifyCompany } from "../data/authRepository";
import { errorCode } from "./auth";

export function createCompanyRegister(verifyToken: () => string | null) {
  const form = $state<CompanyRegisterInput>({ ...emptyCompanyForm });
  let password = $state("");
  let confirm = $state("");
  let busy = $state(false);
  let error = $state<string | null>(null);
  let sentTo = $state<string | null>(null);
  let activated = $state<string | null>(null);

  async function submit(e: Event): Promise<void> {
    e.preventDefault();
    error = null;
    const token = verifyToken();
    if (token !== null && password !== confirm) { error = locale.ui("Passwords do not match."); return; }
    busy = true;
    try {
      if (token !== null) {
        activated = (await verifyCompany(token, password)).email;
      } else {
        await registerCompany({ ...form, lang: mailLang(locale.lang) });
        sentTo = form.email.trim();
      }
    } catch (err) {
      const code = errorCode(err, "");
      error = code ? locale.feedback(code) : locale.ui("Could not save changes. Try again.");
    } finally {
      busy = false;
    }
  }

  return {
    form,
    get password() { return password; }, set password(v: string) { password = v; },
    get confirm() { return confirm; }, set confirm(v: string) { confirm = v; },
    get busy() { return busy; },
    get error() { return error; },
    get sentTo() { return sentTo; }, set sentTo(v: string | null) { sentTo = v; },
    get activated() { return activated; },
    submit,
  };
}

export type CompanyRegister = ReturnType<typeof createCompanyRegister>;
