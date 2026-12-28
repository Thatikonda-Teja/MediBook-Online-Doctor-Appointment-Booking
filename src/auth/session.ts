import type { AuthUser } from "../types";

export function getStoredUser(): AuthUser | null {
  const storedUser = localStorage.getItem("authUser");
  if (!storedUser) return null;

  try {
    const user: unknown = JSON.parse(storedUser);
    if (
      typeof user !== "object" ||
      user === null ||
      !("id" in user) ||
      typeof user.id !== "number" ||
      !("username" in user) ||
      typeof user.username !== "string" ||
      !("useremail" in user) ||
      typeof user.useremail !== "string" ||
      !("roles" in user) ||
      !Array.isArray(user.roles) ||
      !user.roles.every((role: unknown) => typeof role === "string")
    ) {
      return null;
    }

    return {
      id: user.id,
      username: user.username,
      useremail: user.useremail,
      roles: user.roles,
    };
  } catch {
    return null;
  }
}
