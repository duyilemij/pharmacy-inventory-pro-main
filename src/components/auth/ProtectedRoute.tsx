import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ROLE_DEFAULT_ROUTES } from "@/data/users";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
  adminOnly?: boolean;
}

const ProtectedRoute = ({ children, requiredPermissions = [], adminOnly = false }: ProtectedRouteProps) => {
  const { user, hasPermission } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  // Admin-only routes: silently redirect non-admins to their default page
  if (adminOnly && user.role !== "admin") {
    return <Navigate to={ROLE_DEFAULT_ROUTES[user.role] || "/pos"} replace />;
  }

  if (requiredPermissions.length > 0 && !requiredPermissions.some((p) => hasPermission(p))) {
    const defaultRoute = ROLE_DEFAULT_ROUTES[user.role] || "/";
    return <Navigate to={defaultRoute} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
