import { Navigate, Outlet } from "react-router";
import { getToken, getUserRole } from "../utils/api";

function ProtectedRoute({ allowedRoles }) {
  const token = getToken();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = getUserRole();
    if (!userRole || !allowedRoles.includes(userRole)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return <Outlet />;
}

export default ProtectedRoute;
