import { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { AppUser, AppRole, MOCK_USERS, ROLE_PERMISSIONS } from "@/data/users";

interface LoginResult {
  success: boolean;
  error?: string;
  user?: AppUser;
}

interface AuthContextType {
  user: AppUser | null;
  login: (email: string, password: string) => LoginResult;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: AppRole) => boolean;
  isAdmin: boolean;
  updateUser: (fields: Partial<AppUser>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() => {
    const stored = sessionStorage.getItem("auth_user");
    return stored ? JSON.parse(stored) : null;
  });

  const login = useCallback((email: string, _password: string): LoginResult => {
    const found = MOCK_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return { success: false, error: "Invalid email or password." };
    if (!found.enabled) return { success: false, error: "Account is disabled. Contact an admin." };
    sessionStorage.setItem("auth_user", JSON.stringify(found));
    setUser(found);
    return { success: true, user: found };
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem("auth_user");
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) return false;
      return ROLE_PERMISSIONS[user.role]?.includes(permission) ?? false;
    },
    [user]
  );

  const hasRole = useCallback(
    (role: AppRole) => user?.role === role,
    [user]
  );

  const isAdmin = user?.role === "admin";

  const updateUser = useCallback((fields: Partial<AppUser>) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...fields };
      sessionStorage.setItem("auth_user", JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, hasPermission, hasRole, isAdmin, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
