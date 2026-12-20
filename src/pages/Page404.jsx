import { Link } from "react-router-dom";
import Img404 from "../assets/Img404";
import LanguageToggle from "../components/LanguageToggle";
import { useLanguage } from "../hooks/useLanguage";

const Page404 = () => {
  const { t } = useLanguage();

  return (
    <>
      <div className="fixed right-4 top-4 z-10">
        <LanguageToggle />
      </div>
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center gap-6 px-4 py-10 sm:gap-10">
        <h1 className="text-balance text-center text-3xl font-semibold tracking-tight md:text-5xl">
          {t("notFound.title")}
        </h1>
        <div className="w-full max-w-[320px] sm:max-w-[500px]">
          <Img404 />
        </div>
        <h3 className="text-balance text-center text-base text-muted-foreground">
          {t("notFound.backPrefix")}
          <Link to={"/"} className="text-primary underline underline-offset-2">
            {t("notFound.home")}
          </Link>
          {t("notFound.backSuffix")}
        </h3>
      </div>
    </>
  );
};

export default Page404;
