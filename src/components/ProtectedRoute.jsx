import PropTypes from "prop-types";
import { useAuth } from "../hooks/useAuth";
import { Navigate } from "react-router-dom";
import { useLanguage } from "../hooks/useLanguage";

const ProtectedRoute = ({ children }) => {
  const { session } = useAuth();
  const { t } = useLanguage();

  if (session === undefined) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm text-muted-foreground">{t("misc.loading")}</p>
      </div>
    );
  }
  return <>{session ? <>{children}</> : <Navigate to="/signin" />}</>;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
};

export default ProtectedRoute;
