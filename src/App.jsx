import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CatalogProvider } from "./context/CatalogContext";
import Home from "./pages/Home";
import Page404 from "./pages/Page404";
import ProtectedRoute from "./components/ProtectedRoute";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import ResetPassword from "./pages/ResetPassword";
import { ToastContainer } from "react-toastify";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";

const App = () => {
  return (
    <AuthProvider>
      <CatalogProvider>
        <div className="flex min-h-dvh w-full flex-col bg-background text-foreground">
          <Routes>
          <Route exact path="/" element={<Home />} />
          <Route
            exact
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            exact
            path="/admin"
            element={
              <ProtectedRoute>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route exact path="/signin" element={<SignIn />} />
          <Route exact path="/signup" element={<SignUp />} />
          <Route
            exact
            path="/reset-password"
            element={<ResetPassword />}
          />
          <Route path="*" element={<Page404 />} />
        </Routes>
          <ToastContainer theme="dark" />
        </div>
      </CatalogProvider>
    </AuthProvider>
  );
};

export default App;
