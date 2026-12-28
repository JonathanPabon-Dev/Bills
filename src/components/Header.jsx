import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBell,
  faChevronDown,
  faEllipsisVertical,
  faMoon,
  faSun,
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
import { subscribeToPush, unsubscribeFromPush } from "../pwa/push";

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
      // Local notifications off; drop the server-side push subscription too
      // (fire-and-forget: the fallback already succeeded).
      unsubscribeFromPush();
      return;
    }
    const permission = await requestNotificationPermission();
    if (permission === "granted") {
      setNotificationsOn(true);
      // Keep the local fallback working and add the server-side push so the
      // reminder reaches the user even when the app is closed (Stage 6).
      subscribeToPush({ lang });
    }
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
              aria-label={
                notificationsOn
                  ? t("reminders.disableLabel")
                  : t("reminders.toggleLabel")
              }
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
              <div className="flex items-center px-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === "dark"}
                  aria-label={t("theme.darkMode")}
                  title={
                    theme === "dark" ? t("theme.toLight") : t("theme.toDark")
                  }
                  className="inline-flex h-11 items-center rounded-full px-1 hover:bg-muted"
                  onClick={toggleTheme}
                >
                  <span
                    className={`relative inline-block h-7 w-[52px] rounded-full border transition-colors duration-200 ease-out motion-reduce:transition-none ${
                      theme === "dark"
                        ? "border-accent bg-accent"
                        : "border-border bg-muted"
                    }`}
                  >
                    <span
                      className={`absolute left-[2px] top-[2px] flex size-[22px] items-center justify-center rounded-full border transition-[transform,background-color,color] duration-200 ease-out motion-reduce:transition-none ${
                        theme === "dark"
                          ? "translate-x-6 border-status-ink bg-status-ink text-paid"
                          : "border-border bg-card text-muted-foreground"
                      }`}
                    >
                      <FontAwesomeIcon
                        icon={theme === "dark" ? faMoon : faSun}
                        aria-hidden="true"
                        style={{ fontSize: "10px" }}
                      />
                    </span>
                  </span>
                </button>
              </div>
              <div className="flex items-center px-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={lang === "en"}
                  aria-label={t("misc.language")}
                  title={t("misc.switchLanguage")}
                  className="inline-flex h-11 items-center rounded-full px-1 hover:bg-muted"
                  onClick={() => setLang(lang === "es" ? "en" : "es")}
                >
                  <span className="relative inline-block h-7 w-[68px] rounded-full border border-border bg-muted">
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 z-[1] inline-flex w-1/2 items-center justify-center text-[11px] font-bold ${
                        lang === "es"
                          ? "text-status-ink"
                          : "text-muted-foreground"
                      }`}
                    >
                      ES
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-0 right-0 z-[1] inline-flex w-1/2 items-center justify-center text-[11px] font-bold ${
                        lang === "en"
                          ? "text-status-ink"
                          : "text-muted-foreground"
                      }`}
                    >
                      EN
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute left-[2px] top-[2px] h-[22px] w-[30px] rounded-full border border-accent bg-accent transition-transform duration-200 ease-out motion-reduce:transition-none ${
                        lang === "en" ? "translate-x-8" : ""
                      }`}
                    />
                  </span>
                </button>
              </div>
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
