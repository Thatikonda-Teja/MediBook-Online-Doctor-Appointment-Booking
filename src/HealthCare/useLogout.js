import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../api";
import { showError, showSuccess } from "../Toastify";

export default function useLogout() {
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    try {
      await logoutUser();
      showSuccess("Signed out successfully.");
    } catch (error) {
      const detail = error instanceof Error ? ` ${error.message}` : "";
      showError(
        `Server logout could not be confirmed. Your browser session was cleared; the access token may remain valid until it expires.${detail}`,
      );
    } finally {
      localStorage.removeItem("authToken");
      localStorage.removeItem("authUser");
      navigate("/Login", { replace: true });
    }
  }

  return { signOut, isSigningOut };
}
