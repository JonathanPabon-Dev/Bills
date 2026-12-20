import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faChevronDown,
  faEllipsisVertical,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useLanguage } from "../hooks/useLanguage";
import { useTheme } from "../hooks/useTheme";
import { toast } from "react-toastify";
import { Button } from "./ui/button";
import {
  notificationsEnabled,
  notificationsSupported,
  requestNotificationPermission,
  setNotificationsPreference,
} from "../pwa/notifications";

const menuItemClass =
  "flex w-full items-center px-3 py-2.5 text-left text-sm hover:bg-muted";

const Header = () => {
  const { session, signOut } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOn, setNotificationsOn] = useState(() =>
    notificationsEnabled(),
  );
  const menuRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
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

  const toggleMenu = (event) => {
    triggerRef.current = event.currentTarget;
    setMenuOpen((open) => !open);
  };

  const handleToggleNotifications = async () => {
    if (notificationsOn) {
      setNotificationsPreference(false);
      setNotificationsOn(false);
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission === "granted") setNotificationsOn(true);
  };

  return (
    <header className="border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <img src="bill.svg" alt="" className="size-6" />
          <span className="text-sm font-semibold tracking-tight">Bills</span>
        </div>

        <div className="flex items-center gap-1">
          {notificationsSupported() && (
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label={t("reminders.toggleLabel")}
              aria-pressed={notificationsOn}
              onClick={handleToggleNotifications}
              className="text-muted-foreground"
            >
              <FontAwesomeIcon
                icon={faBell}
                aria-hidden="true"
                style={{ fontSize: "18px" }}
              />
            </Button>
          )}

          <div className="relative" ref={menuRef}>
            <Button
            variant="ghost"
            size="icon"
            type="button"
            onClick={toggleMenu}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={t("header.actions")}
            className="md:hidden"
          >
            <FontAwesomeIcon
              icon={faEllipsisVertical}
              aria-hidden="true"
              style={{ fontSize: "20px" }}
            />
          </Button>

          <button
            type="button"
            onClick={toggleMenu}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={t("header.account")}
            className="hidden h-[38px] max-w-[45vw] items-center gap-2 rounded-full px-3 text-sm text-muted-foreground hover:bg-muted md:inline-flex"
          >
            <span className="truncate">{session?.user?.email}</span>
            <FontAwesomeIcon
              icon={faChevronDown}
              aria-hidden="true"
              className={`transition-transform duration-200 motion-reduce:transition-none ${
                menuOpen ? "rotate-180" : ""
              }`}
              style={{ fontSize: "12px" }}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label={t("header.actions")}
              className="absolute right-0 top-full z-20 mt-1.5 w-52 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg"
            >
              <p
                className="truncate px-3 py-2.5 text-sm text-muted-foreground md:hidden"
                title={session?.user?.email}
              >
                {session?.user?.email}
              </p>
              <div className="border-t border-border md:hidden" />
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={runAndClose(() => navigate("/admin"))}
              >
                {t("header.admin")}
              </button>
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
