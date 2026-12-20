import { render } from "@testing-library/react";
import { LanguageProvider } from "../context/LanguageContext";

export const renderWithLanguage = (ui, { lang = "es" } = {}) => {
  localStorage.setItem("lang", lang);
  return render(<LanguageProvider>{ui}</LanguageProvider>);
};
