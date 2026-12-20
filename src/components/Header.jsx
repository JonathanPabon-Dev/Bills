import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEllipsisVertical,
  faSignOut,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { useTheme } from "../hooks/useTheme";
import { toast } from "react-toastify";
import ThemeToggle from "./ThemeToggle";
import LanguageToggle from "./LanguageToggle";
import { Button } from "./ui/button";

const menuItemClass =
  "flex w-full items-center px-3 py-2.5 text-left text-sm hover:bg-muted";

const Header = () => {
  const { session, signOut } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    try {
      const result = await signOut();
      if (result.success) {
        navigate("/");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error(error.message);
    }
  };

  const runAndClose = (action) => () => {
    action();
    setMenuOpen(false);
  };

  return (
    <header className="border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <img src="bill.svg" alt="" className="size-6" />
          <span className="text-sm font-semibold tracking-tight">Bills</span>
        </div>
        <div className="flex items-center gap-2">
          <p
            className="hidden max-w-[40vw] truncate text-sm text-muted-foreground md:block"
            title={session?.user?.email}
          >
            {session?.user?.email}
          </p>

          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <LanguageToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              title={t("auth.signOut")}
              aria-label={t("auth.signOut")}
              type="button"
              className="text-danger hover:bg-danger/10"
            >
              <FontAwesomeIcon
                icon={faSignOut}
                aria-hidden="true"
                style={{ fontSize: "20px" }}
              />
            </Button>
          </div>

          <div className="relative md:hidden" ref={menuRef}>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={t("header.actions")}
            >
              <FontAwesomeIcon
                icon={faEllipsisVertical}
                aria-hidden="true"
                style={{ fontSize: "20px" }}
              />
            </Button>
            {menuOpen && (
              <div
                role="menu"
                aria-label={t("header.actions")}
                className="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-md border border-border bg-card py-1 shadow-lg"
              >
                <p
                  className="truncate px-3 py-2.5 text-sm text-muted-foreground"
                  title={session?.user?.email}
                >
                  {session?.user?.email}
                </p>
                <div className="border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={runAndClose(toggleTheme)}
                >
                  {theme === "dark" ? t("theme.toLight") : t("theme.toDark")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={menuItemClass}
                  onClick={runAndClose(() =>
                    setLang(lang === "es" ? "en" : "es"),
                  )}
                >
                  {lang === "es" ? "English" : "Español"}
                </button>
                <div className="my-1 border-t border-border" />
                <button
                  type="button"
                  role="menuitem"
                  className={`${menuItemClass} font-medium text-danger hover:bg-danger/10`}
                  onClick={handleSignOut}
                >
                  {t("auth.signOut")}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
