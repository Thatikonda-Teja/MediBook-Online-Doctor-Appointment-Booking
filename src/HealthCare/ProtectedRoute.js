import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ requiredRole, children }) {
  const token = localStorage.getItem("authToken");
  let user;
  try {
    user = JSON.parse(localStorage.getItem("authUser") || "null");
  } catch {
    user = null;
  }

  if (!token || !user) return <Navigate to="/Login" replace />;
  const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  if (!user.roles?.some((role) => allowedRoles.includes(role))) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
}
