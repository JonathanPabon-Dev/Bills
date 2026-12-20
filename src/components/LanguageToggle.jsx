import { useLanguage } from "../hooks/useLanguage";
import { Button } from "./ui/button";

const LanguageToggle = () => {
  const { lang, setLang, t } = useLanguage();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => setLang(lang === "es" ? "en" : "es")}
      aria-label={t("misc.switchLanguage")}
      title={t("misc.switchLanguage")}
      className="text-xs font-semibold"
    >
      {lang.toUpperCase()}
    </Button>
  );
};

export default LanguageToggle;
