// Tests for the language system (src/i18n.js and src/data.js helpers):
// device-locale mapping, the translation lookup with English fallback
// and {vars}, the provider's saved-choice / device-locale startup,
// switching and persistence, the option/payment/language label helpers,
// and the drink-name localisation. The device locale comes from the
// expo-localization stub in jest.setup.js, steered per test through the
// __leafhausMockLocales global. Run them with: npm test

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import { Text, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  LanguageProvider,
  useLanguage,
  resolveLanguage,
  translate,
  optionLabel,
  paymentLabel,
  languageLabel,
  LANGUAGE_STORAGE_KEY,
} from '../i18n';
import { LANGUAGES } from '../translations';
import { DRINKS, localizeDrink, localizeItemName } from '../data';

// The probe shows the current language and two translated strings, and
// exposes language switching, so the tests can drive the provider
// through the UI.
function Probe() {
  const { lang, setLang, t } = useLanguage();
  return (
    <>
      <Text testID="lang">{lang}</Text>
      <Text testID="home">{t('tabs.home')}</Text>
      <Text testID="voucher">{t('cart.voucherApplied', { percent: 50 })}</Text>
      <TouchableOpacity testID="pick-ms" onPress={() => setLang('ms')}>
        <Text>Malay</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="pick-xx" onPress={() => setLang('xx')}>
        <Text>Unknown</Text>
      </TouchableOpacity>
    </>
  );
}

function renderProbe() {
  render(
    <LanguageProvider>
      <Probe />
    </LanguageProvider>
  );
}

function lang() {
  return screen.getByTestId('lang').props.children;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  delete globalThis.__leafhausMockLocales;
});

afterEach(() => {
  delete globalThis.__leafhausMockLocales;
});

describe('resolveLanguage', () => {
  // Each device locale maps to one of the four languages; anything
  // else, including no locale at all, falls back to English.
  test.each([
    ['en-US', 'en'],
    ['en', 'en'],
    ['fr-FR', 'en'],
    ['de-DE', 'en'],
    ['zh-Hant-TW', 'zh-TW'],
    ['zh-Hant', 'zh-TW'],
    ['zh-TW', 'zh-TW'],
    ['zh-HK', 'zh-TW'],
    ['zh_Hant_TW', 'zh-TW'],
    ['zh-Hans-CN', 'zh-CN'],
    ['zh-Hans', 'zh-CN'],
    ['zh-CN', 'zh-CN'],
    ['zh-SG', 'zh-CN'],
    ['zh', 'zh-CN'],
    ['ms-MY', 'ms'],
    ['ms', 'ms'],
    [undefined, 'en'],
    ['', 'en'],
  ])('maps %s to %s', (locale, expected) => {
    expect(resolveLanguage(locale)).toBe(expected);
  });
});

describe('translate', () => {
  // The lookup finds the string in the requested language.
  test('looks a string up in the requested language', () => {
    expect(translate('zh-CN', 'tabs.home')).toBe('首页');
    expect(translate('zh-TW', 'tabs.home')).toBe('首頁');
    expect(translate('ms', 'tabs.home')).toBe('Utama');
  });

  // An unknown language falls back to English.
  test('falls back to English for an unknown language', () => {
    expect(translate('xx', 'tabs.home')).toBe('Home');
  });

  // A missing key is shown as the key itself, never as a blank.
  test('returns the key itself when the key does not exist', () => {
    expect(translate('ms', 'no.such.key')).toBe('no.such.key');
    expect(translate('en', 'no.such.key')).toBe('no.such.key');
  });

  // {vars} are filled in, so word order can differ per language.
  test('fills in {vars} in any order', () => {
    expect(
      translate('en', 'menu.comingSoonTitle', { flag: '🇸🇬', name: 'Singapore' })
    ).toBe('🇸🇬 Singapore — Coming soon');
    expect(
      translate('ms', 'menu.comingSoonTitle', { flag: '🇸🇬', name: 'Singapura' })
    ).toBe('🇸🇬 Singapura — Akan datang');
  });

  // Without vars the placeholders stay as written.
  test('leaves placeholders alone when no vars are given', () => {
    expect(translate('en', 'cart.voucherApplied')).toBe(
      'Voucher applied: {percent}% off.'
    );
  });
});

describe('optionLabel, paymentLabel and languageLabel', () => {
  // Stored option values are English; the label is looked up at display.
  test('optionLabel translates a stored option value', () => {
    expect(optionLabel('ms', 'size', 'Large')).toBe('Besar');
    expect(optionLabel('zh-CN', 'ice', 'No Ice')).toBe('去冰');
    expect(optionLabel('en', 'sweet', 'Less Sweet')).toBe('Less Sweet');
  });

  // An unknown option value falls back to the translation key.
  test('optionLabel returns the key for an unknown value', () => {
    expect(optionLabel('en', 'size', 'Huge')).toBe('option.size.Huge');
  });

  // Touch 'n Go is a brand name and stays; Card and Cash translate;
  // an unknown method is shown as stored.
  test('paymentLabel keeps the brand and translates Card and Cash', () => {
    expect(paymentLabel('ms', "Touch 'n Go")).toBe("Touch 'n Go");
    expect(paymentLabel('ms', 'Card')).toBe('Kad');
    expect(paymentLabel('zh-TW', 'Cash')).toBe('現金');
    expect(paymentLabel('ms', 'PayNow')).toBe('PayNow');
  });

  // The language label is the language's own name.
  test('languageLabel gives the language its own name', () => {
    expect(languageLabel('ms')).toBe('Bahasa Melayu');
    expect(languageLabel('zh-CN')).toBe('简体中文');
    expect(languageLabel('xx')).toBe('xx');
  });
});

describe('LanguageProvider', () => {
  // Nothing saved and a US-English device: the app opens in English.
  test('starts with English when nothing is saved', () => {
    renderProbe();
    expect(lang()).toBe('en');
    expect(screen.getByTestId('home').props.children).toBe('Home');
  });

  // A saved Malay choice is loaded when the provider mounts.
  test('loads a saved Malay choice', async () => {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'ms');
    renderProbe();
    await waitFor(() => expect(lang()).toBe('ms'));
    expect(screen.getByTestId('home').props.children).toBe('Utama');
    expect(screen.getByTestId('voucher').props.children).toBe(
      'Baucar digunakan: diskaun 50%.'
    );
  });

  // A saved value that is not a language is ignored, and the device
  // locale is used instead — here a Traditional Chinese device.
  test('ignores a saved unknown language and uses the device locale', async () => {
    globalThis.__leafhausMockLocales = [{ languageTag: 'zh-Hant-TW' }];
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'xx');
    renderProbe();
    await waitFor(() => expect(lang()).toBe('zh-TW'));
    expect(screen.getByTestId('home').props.children).toBe('首頁');
  });

  // A Traditional Chinese device with nothing saved opens in Traditional.
  test('uses the device locale when nothing is saved', async () => {
    globalThis.__leafhausMockLocales = [{ languageTag: 'zh-Hant-TW' }];
    renderProbe();
    await waitFor(() => expect(lang()).toBe('zh-TW'));
  });

  // A Malay device with nothing saved opens in Malay.
  test('a Malay device opens in Malay', async () => {
    globalThis.__leafhausMockLocales = [{ languageTag: 'ms-MY' }];
    renderProbe();
    await waitFor(() => expect(lang()).toBe('ms'));
  });

  // When the device reports no locales at all, English is used.
  test('falls back to English when the device reports no locales', async () => {
    globalThis.__leafhausMockLocales = [];
    renderProbe();
    await waitFor(() => expect(AsyncStorage.getItem).toHaveBeenCalled());
    expect(lang()).toBe('en');
  });

  // When the saved choice cannot be read at all, the device locale is
  // used instead — here a Traditional Chinese device.
  // (getItem is already a jest.fn from the AsyncStorage mock, so the
  // one-time rejection goes straight on it — spying on it and restoring
  // breaks the mock for the rest of the file.)
  test('keeps the device locale when reading the saved choice fails', async () => {
    globalThis.__leafhausMockLocales = [{ languageTag: 'zh-Hant-TW' }];
    AsyncStorage.getItem.mockRejectedValueOnce(new Error('storage down'));
    renderProbe();
    await waitFor(() => expect(lang()).toBe('zh-TW'));
  });

  // Switching the language updates the screen and saves the choice —
  // and the startup effect must not overwrite the pick when it lands
  // afterwards (it reads the saved choice asynchronously, so it can
  // still be waiting when the user picks).
  test('setLang switches to Malay and saves it', async () => {
    renderProbe();
    fireEvent.press(screen.getByTestId('pick-ms'));
    expect(lang()).toBe('ms');
    expect(screen.getByTestId('home').props.children).toBe('Utama');
    await waitFor(async () => {
      expect(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('ms');
    });
    expect(lang()).toBe('ms');
  });

  // An unknown code is refused: the language stays and nothing is saved.
  test('setLang ignores an unknown code', async () => {
    renderProbe();
    fireEvent.press(screen.getByTestId('pick-xx'));
    expect(lang()).toBe('en');
    expect(await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)).toBeNull();
  });

  // The language still switches for this session when saving fails.
  test('setLang still switches when saving fails', async () => {
    AsyncStorage.setItem.mockRejectedValueOnce(new Error('storage down'));
    renderProbe();
    fireEvent.press(screen.getByTestId('pick-ms'));
    expect(lang()).toBe('ms');
    await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalled());
    expect(lang()).toBe('ms');
  });
});

describe('useLanguage without a provider', () => {
  // Outside the provider the hook falls back to plain English, so a
  // screen rendered on its own still shows English instead of crashing;
  // switching there is a harmless no-op.
  test('falls back to English and ignores setLang', () => {
    render(<Probe />);
    expect(lang()).toBe('en');
    expect(screen.getByTestId('home').props.children).toBe('Home');
    fireEvent.press(screen.getByTestId('pick-ms'));
    expect(lang()).toBe('en');
  });
});

describe('localizeDrink and localizeItemName', () => {
  // A built-in drink shows its name and description in the language.
  test('localizeDrink gives the drink name in Malay', () => {
    const drink = localizeDrink(DRINKS[0], 'ms');
    expect(drink.name).toBe('Teh Tulen Matcha Melati');
    expect(drink.desc).toBe('Teh hijau melati dengan matcha');
    expect(drink.id).toBe(1);
    expect(drink.price).toBe(11.9);
  });

  // The Chinese names and descriptions are translated too.
  test('localizeDrink gives the drink name in Chinese', () => {
    expect(localizeDrink(DRINKS[4], 'zh-CN').name).toBe('芒果绿茶');
    expect(localizeDrink(DRINKS[4], 'zh-TW').name).toBe('芒果綠茶');
    expect(localizeDrink(DRINKS[4], 'zh-CN').desc).toBe('新鲜芒果，茉莉绿茶');
  });

  // A database drink whose English name matches a built-in drink is
  // shown in the current language too — this is how the menu translates
  // when it loads from the database.
  test('localizeDrink translates a database drink by its English name', () => {
    const dbDrink = {
      id: 1,
      name: 'Jasmine Matcha Pure Tea',
      desc: 'Jasmine green tea with matcha',
    };
    expect(localizeDrink(dbDrink, 'zh-CN').name).toBe('茉莉抹茶纯茶');
    expect(localizeDrink(dbDrink, 'zh-CN').desc).toBe('茉莉绿茶加抹茶');
    expect(localizeDrink(dbDrink, 'ms').name).toBe('Teh Tulen Matcha Melati');
  });

  // A drink without translations whose name matches no built-in drink
  // just shows its English name and description.
  test('localizeDrink falls back to English without translations', () => {
    const dbDrink = { id: 101, name: 'DB Test Tea', desc: 'From the database' };
    expect(localizeDrink(dbDrink, 'ms').name).toBe('DB Test Tea');
    expect(localizeDrink(dbDrink, 'ms').desc).toBe('From the database');
  });

  // A drink whose translations lack the language also falls back.
  test('localizeDrink falls back when the language is missing', () => {
    const partial = {
      id: 99,
      name: 'Test Tea',
      desc: 'Test desc',
      names: { en: 'Test Tea' },
      descs: { en: 'Test desc' },
    };
    expect(localizeDrink(partial, 'ms').name).toBe('Test Tea');
    expect(localizeDrink(partial, 'ms').desc).toBe('Test desc');
  });

  // No drink at all stays no drink.
  test('localizeDrink passes null through', () => {
    expect(localizeDrink(null, 'ms')).toBeNull();
    expect(localizeDrink(undefined, 'ms')).toBeUndefined();
  });

  // The order history stores the English name; it is shown in the
  // current language by matching it back to the built-in drink.
  test('localizeItemName translates a stored English name', () => {
    expect(localizeItemName('Jasmine Matcha Pure Tea', 'ms')).toBe(
      'Teh Tulen Matcha Melati'
    );
    expect(localizeItemName('Mango Green Tea', 'zh-CN')).toBe('芒果绿茶');
    // An unknown language falls back to the stored English name.
    expect(localizeItemName('Jasmine Matcha Pure Tea', 'xx')).toBe(
      'Jasmine Matcha Pure Tea'
    );
  });

  // A name that matches no built-in drink is shown as stored.
  test('localizeItemName keeps an unknown name as stored', () => {
    expect(localizeItemName('DB Test Tea', 'ms')).toBe('DB Test Tea');
  });
});

describe('LANGUAGES', () => {
  // The four languages, in the order the Me tab lists them.
  test('lists English, Simplified, Traditional and Malay', () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual([
      'en',
      'zh-CN',
      'zh-TW',
      'ms',
    ]);
  });
});
