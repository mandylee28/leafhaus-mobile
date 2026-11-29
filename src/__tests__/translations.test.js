// Tests for the string table (src/translations.js): every key exists in
// all four languages, and every drink has a name and description in all
// four languages — so a half-translated key cannot slip in unnoticed.
// Run them with: npm test

import { LANGUAGES, STRINGS } from '../translations';
import { DRINKS } from '../data';

describe('translations', () => {
  // Every key in the English column exists, non-empty, in the other
  // three languages too.
  test('every English key exists in all four languages', () => {
    const codes = LANGUAGES.map((l) => l.code);
    Object.keys(STRINGS.en).forEach((key) => {
      codes.forEach((code) => {
        expect(STRINGS[code][key]).toBeDefined();
        expect(typeof STRINGS[code][key]).toBe('string');
        expect(STRINGS[code][key].length).toBeGreaterThan(0);
      });
    });
  });

  // Every drink has a name and description in all four languages, and
  // the English entries match the canonical name and description.
  test('every drink has a name and description in all four languages', () => {
    expect(DRINKS).toHaveLength(7);
    const codes = LANGUAGES.map((l) => l.code);
    DRINKS.forEach((drink) => {
      codes.forEach((code) => {
        expect(drink.names[code]).toBeDefined();
        expect(drink.descs[code]).toBeDefined();
      });
      expect(drink.names.en).toBe(drink.name);
      expect(drink.descs.en).toBe(drink.desc);
    });
  });

  // The language list matches the string table exactly.
  test('the language list matches the string table', () => {
    expect(Object.keys(STRINGS).sort()).toEqual(
      LANGUAGES.map((l) => l.code).sort()
    );
  });
});
