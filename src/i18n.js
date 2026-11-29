// Leafhaus — tiny context-based i18n, no library.
//
// The language is chosen in this order: the saved choice on the device
// (AsyncStorage) wins; otherwise the device locale from expo-localization
// is mapped to one of the four supported languages; anything else falls
// back to English. The choice is saved whenever it changes, so the app
// opens in the same language next time.
//
// The default context is plain English, so a screen rendered on its own
// (in a test, or before the provider mounts) still shows English instead
// of crashing — the provider, mounted in App, replaces it with the real
// language. The default setLang is a no-op: outside the provider there
// is nowhere to save a choice to.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { LANGUAGES, STRINGS } from './translations';

export const LANGUAGE_STORAGE_KEY = 'leafhaus_language_v1';
export const DEFAULT_LANGUAGE = 'en';

// Map a device locale tag (e.g. 'zh-Hant-TW', 'ms-MY', 'en-US') to one
// of the four supported languages. Traditional Chinese covers zh-Hant,
// zh-TW and zh-HK; Simplified covers zh-Hans, zh-CN and zh-SG; a bare
// 'zh' defaults to Simplified. Anything unrecognised falls back to English.
export function resolveLanguage(locale) {
  if (!locale) return DEFAULT_LANGUAGE;
  const tag = String(locale).replace('_', '-').toLowerCase();
  if (
    tag.startsWith('zh-hant') ||
    tag.startsWith('zh-tw') ||
    tag.startsWith('zh-hk')
  ) {
    return 'zh-TW';
  }
  if (
    tag.startsWith('zh-hans') ||
    tag.startsWith('zh-cn') ||
    tag.startsWith('zh-sg')
  ) {
    return 'zh-CN';
  }
  if (tag.startsWith('zh')) return 'zh-CN';
  if (tag.startsWith('ms')) return 'ms';
  return DEFAULT_LANGUAGE;
}

// Look a string up in a language, falling back to English, then to the
// key itself so a missing translation never shows a blank. {vars} in the
// string are replaced from vars, so word order can differ per language.
export function translate(lang, key, vars) {
  const table = STRINGS[lang] || STRINGS.en;
  let text = table[key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    Object.keys(vars).forEach((name) => {
      text = text.split('{' + name + '}').join(String(vars[name]));
    });
  }
  return text;
}

// The display label for a stored option value (size, ice, sweetness).
// The cart and the order history store the English value, so the label
// is looked up at display time — the stored value never changes, only
// what the user sees.
export function optionLabel(lang, kind, value) {
  return translate(lang, 'option.' + kind + '.' + value);
}

// The display label for a stored payment method. Touch 'n Go is a brand
// name and stays as it is in every language; an unknown method is shown
// as stored, never as a translation key.
export function paymentLabel(lang, method) {
  if (method === "Touch 'n Go") return method;
  if (method === 'Card' || method === 'Cash') {
    return translate(lang, 'payment.' + method.toLowerCase());
  }
  return method;
}

// The display label for a language code ('ms' → 'Bahasa Melayu').
// The label is the language's own name, so it never changes with the
// current language; an unknown code is shown as stored.
export function languageLabel(code) {
  const found = LANGUAGES.find((l) => l.code === code);
  return found ? found.label : code;
}

const LanguageContext = createContext({
  lang: DEFAULT_LANGUAGE,
  setLang: () => {},
  t: (key, vars) => translate(DEFAULT_LANGUAGE, key, vars),
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(DEFAULT_LANGUAGE);
  // True once a language has been picked in this session. The startup
  // effect reads the saved choice asynchronously, so it can still be
  // waiting when the user picks a language — without this guard it
  // would then overwrite the pick with the device locale (seen in the
  // MeScreen switch test, where the effect landed after the submit).
  const settledRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (saved && LANGUAGES.some((l) => l.code === saved)) {
          setLangState(saved);
          return;
        }
      } catch (e) {
        // Fall through to the device locale when the saved choice cannot be read.
      }
      if (settledRef.current) return;
      const locales = Localization.getLocales();
      const tag = locales.length > 0 ? locales[0].languageTag : undefined;
      setLangState(resolveLanguage(tag));
    })();
  }, []);

  async function setLang(code) {
    if (!LANGUAGES.some((l) => l.code === code)) {
      return;
    }
    settledRef.current = true;
    setLangState(code);
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, code);
    } catch (e) {
      // The choice still applies for this session when saving fails.
    }
  }

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
