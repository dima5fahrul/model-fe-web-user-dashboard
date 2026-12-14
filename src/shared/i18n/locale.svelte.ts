// Runes counterpart of the prototype's useTranslation(): one shared reactive
// language, so every component and $derived re-evaluates when it changes.
import type { UiMessage } from "./messages";
import { getStoredLang, persistLang, translate, translateExistingText, type Lang, type TranslationKey } from "./i18n";
import { translateApiError, translateEnum, translateUi, translateUiText, type MessageValues } from "./uiLocale";

function syncDocumentLang(lang: Lang): void {
  if (typeof document !== "undefined") document.documentElement.lang = lang;
}

function createLocale() {
  let lang = $state<Lang>(getStoredLang());
  syncDocumentLang(lang);

  return {
    get lang(): Lang { return lang; },
    get intlLocale(): "id-ID" | "en-US" { return lang === "id" ? "id-ID" : "en-US"; },
    setLang(next: Lang): void {
      lang = next;
      persistLang(next);
      syncDocumentLang(next);
    },
    t: (key: TranslationKey): string => translate(lang, key),
    ui: (key: UiMessage, values?: MessageValues): string => translateUi(lang, key, values),
    label: (value: string): string => translateEnum(lang, value),
    feedback: (value: string): string =>
      translateApiError(lang, value) ?? translateUiText(lang, translateExistingText(lang, value)),
  };
}

export const locale = createLocale();
export type { Lang, TranslationKey, UiMessage, MessageValues };
