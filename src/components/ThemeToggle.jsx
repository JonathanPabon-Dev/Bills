import PropTypes from "prop-types";
import { Button } from "./ui/button";
import { useLanguage } from "../hooks/useLanguage";

const ThemeToggle = ({ theme, onToggle }) => {
  const { t } = useLanguage();
  const label = theme === "dark" ? t("theme.toLight") : t("theme.toDark");

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={onToggle}
      aria-label={label}
      title={label}
      className="text-lg"
    >
      {theme === "dark" ? "☀" : "☾"}
    </Button>
  );
};

ThemeToggle.propTypes = {
  theme: PropTypes.oneOf(["light", "dark"]).isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default ThemeToggle;
