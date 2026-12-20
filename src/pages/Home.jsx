import { useNavigate } from "react-router-dom";
import OnlinePaymentsImg from "../assets/OnlinePaymentsImg";
import { Button } from "../components/ui/button";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";

const Home = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <>
      <div className="fixed right-4 top-4 z-10">
        <LanguageToggle />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-6 px-4 py-10 sm:gap-10">
        <h1 className="text-balance text-center text-3xl font-semibold tracking-tight md:text-5xl">
          {t("home.title")}
        </h1>
        <p className="max-w-sm text-balance text-center text-base text-muted-foreground">
          {t("home.subtitle")}
        </p>
        <div className="w-full max-w-[320px] sm:max-w-[500px]">
          <OnlinePaymentsImg />
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-6">
          <Button
            variant="outline"
            size="lg"
            className="w-full rounded-full sm:w-auto"
            type="button"
            onClick={() => {
              navigate("signin");
            }}
          >
            {t("auth.signIn")}
          </Button>
          <Button
            variant="accent"
            size="lg"
            type="button"
            className="h-12 w-full px-6 sm:w-auto"
            onClick={() => {
              navigate("signup");
            }}
          >
            {t("auth.signUp")}
          </Button>
        </div>
      </div>
    </>
  );
};

export default Home;
