import { describe, expect, it } from "vitest";
import { translations, languages } from "./translations";

describe("i18n · paridad de claves", () => {
  it("define los mismos idiomas que expone languages", () => {
    expect(Object.keys(translations).sort()).toEqual([...languages].sort());
  });

  it("EN y ES tienen exactamente las mismas claves y ninguna vacía", () => {
    const en = Object.keys(translations.en).sort();
    const es = Object.keys(translations.es).sort();

    expect(es).toEqual(en);
    for (const lang of languages) {
      for (const [key, value] of Object.entries(translations[lang])) {
        expect(value, `${lang}.${key}`).toBeTruthy();
      }
    }
  });

  it("conserva los mismos placeholders en cada idioma", () => {
    const placeholders = (text) => (text.match(/\{[a-zA-Z]+\}/g) || []).sort();

    for (const key of Object.keys(translations.en)) {
      expect(placeholders(translations.es[key]), key).toEqual(
        placeholders(translations.en[key]),
      );
    }
  });
});
