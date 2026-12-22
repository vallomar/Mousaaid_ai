import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { t } from "@/lib/i18n";

// The rest of the app is in French and Arabic; this page used to be English only
// ("Oops! Page not found"), and its plain <a href="/"> reloaded the whole app.
const NotFound = () => {
  const location = useLocation();
  const { language } = useLanguage();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">404</h1>
        <p className="mb-4 text-xl text-muted-foreground">{t("notFoundTitle", language)}</p>
        <Link to="/" className="text-primary underline hover:text-primary/90">
          {t("notFoundBack", language)}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
