import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";
import { Button } from "../components/ui/button";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";

const SignUp = () => {
  const { signUp } = useAuth();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPasword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const navigate = useNavigate();

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setEmailError(t("auth.wrongEmail"));
      return;
    }
    try {
      setLoading(true);
      const result = await signUp(email, password);

      if (result.success) {
        navigate("/signin");
        toast.success("Sign up successful");
        toast.info("Check your email to confirm your user account");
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
    return regex.test(email);
  };

  const handleEmailBlur = () => {
    setEmailError(!validateEmail(email) ? t("auth.wrongEmail") : "");
  };

  const passwordsMatch =
    password && confirmPassword && password === confirmPassword;

  return (
    <>
      <div className="fixed right-4 top-4 z-10">
        <LanguageToggle />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-4 px-4 py-10">
        <h2 className="text-balance text-center text-xl font-semibold tracking-tight">
          {t("auth.signUp")}
        </h2>
        <p className="text-center text-sm">
          {t("auth.haveAccount")}{" "}
          <Link
            to={"/signin"}
            className="text-primary underline underline-offset-2"
          >
            {t("auth.signInLink")}
          </Link>
        </p>
      <form
        onSubmit={handleSignUp}
        noValidate
        className="flex flex-col rounded-2xl border border-border bg-card p-6 text-card-foreground"
      >
        <div className="flex flex-col">
          <label htmlFor="signup-email" className="mt-4 text-sm font-medium">
            {t("auth.email")}
          </label>
          <input
            id="signup-email"
            name="email"
            autoComplete="email"
            placeholder={t("auth.emailPlaceholder")}
            className={`mt-1 h-12 rounded-[14px] px-3.5 text-[15px] outline-none bg-field focus-visible:ring-2 focus-visible:ring-ring ${emailError ? "border-2 border-red-500" : "border border-input"}`}
            type="email"
            aria-invalid={emailError ? "true" : "false"}
            aria-describedby={emailError ? "signup-email-error" : undefined}
            onChange={(e) => setEmail(e.target.value)}
            required
            onBlur={handleEmailBlur}
          />
          {emailError && (
            <p id="signup-email-error" role="alert" className="mt-1 text-sm text-red-500">
              {emailError}
            </p>
          )}
          <label htmlFor="signup-password" className="mt-4 text-sm font-medium">
            {t("auth.password")}
          </label>
          <input
            id="signup-password"
            name="password"
            autoComplete="new-password"
            placeholder={t("auth.passwordPlaceholder")}
            className="mt-1 h-12 rounded-[14px] border border-input bg-field px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            type="password"
            onChange={(e) => setPasword(e.target.value)}
            required
          />
          <label htmlFor="signup-confirm-password" className="mt-4 text-sm font-medium">
            {t("auth.confirmPassword")}
          </label>
          <input
            id="signup-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder={t("auth.passwordPlaceholder")}
            className={`mt-1 h-12 rounded-[14px] px-3.5 text-[15px] outline-none bg-field focus-visible:ring-2 focus-visible:ring-ring ${
              confirmPassword && !passwordsMatch
                ? "border-2 border-red-500"
                : passwordsMatch
                  ? "border-2 border-green-500"
                  : "border border-input"
            }`}
            type="password"
            aria-invalid={confirmPassword && !passwordsMatch ? "true" : "false"}
            aria-describedby={
              confirmPassword && !passwordsMatch ? "signup-confirm-error" : undefined
            }
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
          {confirmPassword && !passwordsMatch && (
            <p id="signup-confirm-error" role="alert" className="mt-1 text-sm text-red-500">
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
            disabled={loading || !passwordsMatch || emailError}
          >
            {t("auth.signUp")}
          </Button>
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

export default SignUp;
