import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { getStoredUser } from "../auth/session";
import type { UserRole } from "../types";

interface ProtectedRouteProps {
  requiredRole: UserRole | UserRole[];
  children: ReactNode;
}

export default function ProtectedRoute({
  requiredRole,
  children,
}: ProtectedRouteProps) {
  const token = localStorage.getItem("authToken");
  const user = getStoredUser();

  if (!token || !user) return <Navigate to="/Login" replace />;
  const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
  if (!user.roles?.some((role) => allowedRoles.includes(role))) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
}
