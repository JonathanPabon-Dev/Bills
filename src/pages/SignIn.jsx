import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";
import { Button } from "../components/ui/button";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";

const SignIn = () => {
  const { signIn, resetPassword } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPasword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [emailError, setEmailError] = useState("");
  const navigate = useNavigate();

  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setEmailError(t("auth.wrongEmail"));
      return;
    }
    try {
      setLoading(true);
      const result = await signIn(email, password);

      if (result.success) {
        navigate("/dashboard");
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

  const validateEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email !== "") {
      return regex.test(email);
    }
    return true;
  };

  const handleForgotPassword = async () => {
    if (email === "" || !validateEmail(email)) {
      setEmailError(t("auth.wrongEmail"));
      return;
    }
    try {
      setResetting(true);
      const result = await resetPassword(email);
      if (result.success) {
        setError("");
        toast.success(t("auth.resetSent"));
      } else {
        setError(result.error.message);
        toast.error(result.error.message);
      }
    } catch (error) {
      setError(error.message);
      toast.error(error.message);
    } finally {
      setResetting(false);
    }
  };

  const handleEmailBlur = () => {
    setEmailError(!validateEmail(email) ? t("auth.wrongEmail") : "");
  };

  return (
    <>
      <div className="fixed right-4 top-4 z-10">
        <LanguageToggle />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 px-4 py-10">
        <h2 className="text-balance text-center text-xl font-semibold tracking-tight">
          {t("auth.signIn")}
        </h2>
        <p className="text-center text-sm">
          {t("auth.noAccount")}{" "}
          <Link
            to={"/signup"}
            className="text-primary underline underline-offset-2"
          >
            {t("auth.signUpLink")}
          </Link>
        </p>
      <form
        onSubmit={handleSignIn}
        noValidate
        className="flex flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground"
      >
        <div className="flex flex-col">
          <label htmlFor="signin-email" className="mt-4 text-sm font-medium">
            {t("auth.email")}
          </label>
          <input
            id="signin-email"
            name="email"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            className={`mt-1 h-12 rounded-[14px] px-3.5 text-[15px] outline-none bg-field focus-visible:ring-2 focus-visible:ring-ring ${emailError ? "border-2 border-red-500" : "border border-input"}`}
            type="email"
            aria-invalid={emailError ? "true" : "false"}
            aria-describedby={emailError ? "signin-email-error" : undefined}
            onChange={(e) => setEmail(e.target.value)}
            required
            onBlur={handleEmailBlur}
          />
          {emailError && (
            <p id="signin-email-error" role="alert" className="mt-1 text-sm text-red-500">
              {emailError}
            </p>
          )}
          <label htmlFor="signin-password" className="mt-4 text-sm font-medium">
            {t("auth.password")}
          </label>
          <input
            id="signin-password"
            name="password"
            autoComplete="current-password"
            placeholder={t("auth.passwordPlaceholder")}
            className="mt-1 h-12 rounded-[14px] border border-input bg-field px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            type="password"
            onChange={(e) => setPasword(e.target.value)}
            required
          />
          {error && (
            <p role="alert" className="mt-1 text-sm text-red-500">
              {error}
            </p>
          )}
          <Button
            variant="accent"
            type="submit"
            className="mt-5 h-12 w-full rounded-2xl text-[15px]"
            disabled={loading || emailError || email === ""}
          >
            {t("auth.signIn")}
          </Button>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={resetting}
            className="mt-3 self-center text-sm text-primary underline underline-offset-2"
          >
            {t("auth.forgotPassword")}
          </button>
        </div>
      </form>
      <Link
        to="/"
        className="text-center text-sm text-muted-foreground underline underline-offset-2"
      >
        {t("auth.backHome")}
      </Link>
      </div>
    </>
  );
};

export default SignIn;
