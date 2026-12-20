import { createContext, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { translations, languages } from "../i18n/translations";

export const LanguageContext = createContext(null);

const detectLanguage = () => {
  try {
    const stored = localStorage.getItem("lang");
    if (languages.includes(stored)) return stored;
    const browserLang = navigator.language?.toLowerCase() ?? "en";
    return browserLang.startsWith("es") ? "es" : "en";
  } catch {
    return "en";
  }
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => {
    const dict = translations[lang] ?? translations.en;
    return {
      lang,
      locale: lang === "es" ? "es-CO" : "en-US",
      setLang: (next) => {
        if (!languages.includes(next)) return;
        try {
          localStorage.setItem("lang", next);
        } catch {
          /* storage unavailable: language stays for this session */
        }
        setLangState(next);
      },
      t: (key, vars) => {
        let text = dict[key] ?? translations.en[key] ?? key;
        if (vars) {
          for (const [name, replacement] of Object.entries(vars)) {
            text = text.replace(`{${name}}`, String(replacement));
          }
        }
        return text;
      },
    };
  }, [lang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

LanguageProvider.propTypes = {
  children: PropTypes.node,
};
