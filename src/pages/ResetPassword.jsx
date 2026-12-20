import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";
import { Button } from "../components/ui/button";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";

const ResetPassword = () => {
  const { updatePassword } = useAuth();
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const passwordsMatch =
    password && confirmPassword && password === confirmPassword;

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const result = await updatePassword(password);

      if (result.success) {
        toast.success(t("auth.resetSuccess"));
        navigate("/signin");
      } else {
        setError(result.error.message);
      }
    } catch (error) {
      setError(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="fixed right-4 top-4 z-10">
        <LanguageToggle />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 px-4 py-10">
        <h2 className="text-balance text-center text-xl font-semibold tracking-tight">
          {t("auth.resetTitle")}
        </h2>
        <form
          onSubmit={handleResetPassword}
          noValidate
          className="flex flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground"
        >
          <div className="flex flex-col">
            <label
              htmlFor="reset-password"
              className="mt-4 text-sm font-medium"
            >
              {t("auth.newPassword")}
            </label>
            <input
              id="reset-password"
              name="password"
              autoComplete="new-password"
              placeholder={t("auth.passwordPlaceholder")}
              className="mt-1 h-12 rounded-[14px] border border-input bg-field px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
              type="password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <label
              htmlFor="reset-confirm-password"
              className="mt-4 text-sm font-medium"
            >
              {t("auth.confirmPassword")}
            </label>
            <input
              id="reset-confirm-password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder={t("auth.passwordPlaceholder")}
              className={`mt-1 h-12 rounded-[14px] bg-field px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                confirmPassword && !passwordsMatch
                  ? "border-2 border-red-500"
                  : "border border-input"
              }`}
              type="password"
              aria-invalid={
                confirmPassword && !passwordsMatch ? "true" : "false"
              }
              aria-describedby={
                confirmPassword && !passwordsMatch
                  ? "reset-confirm-error"
                  : undefined
              }
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {confirmPassword && !passwordsMatch && (
              <p
                id="reset-confirm-error"
                role="alert"
                className="mt-1 text-sm text-red-500"
              >
                {t("auth.passwordsMismatch")}
              </p>
            )}
            {error && (
              <p role="alert" className="mt-1 text-sm text-red-500">
                {error}
              </p>
            )}
            <Button
              variant="accent"
              type="submit"
              className="mt-5 h-12 w-full rounded-2xl text-[15px]"
              disabled={loading || !passwordsMatch}
            >
              {t("auth.resetSubmit")}
            </Button>
          </div>
        </form>
        <Link
          to="/signin"
          className="text-center text-sm text-muted-foreground underline underline-offset-2"
        >
          {t("auth.backHome")}
        </Link>
      </div>
    </>
  );
};

export default ResetPassword;
