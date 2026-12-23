"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, clearToken, getToken, setToken } from "./api";
import type { AuthResponse, User, UserRole } from "./types";

interface LoginParams {
  identifier?: string;
  email?: string;
  admin_code?: string;
  password: string;
  expected_role: UserRole;
  remember?: boolean;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (params: LoginParams) => Promise<User>;
  register: (payload: Record<string, unknown>, remember?: boolean) => Promise<User>;
  logout: (redirectTo?: string) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function dashboardPathForRole(role: UserRole): string {
  if (role === "technician") return "/technician";
  if (role === "admin") return "/admin";
  return "/customer";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiRequest<User>("/api/auth/me");
      setUser(me);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (params: LoginParams): Promise<User> => {
    const data = await apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier: params.identifier,
        email: params.email,
        admin_code: params.admin_code,
        password: params.password,
        expected_role: params.expected_role,
      }),
    });
    setToken(data.access_token, params.remember ?? true);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(
    async (payload: Record<string, unknown>, remember = true): Promise<User> => {
      const data = await apiRequest<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(data.access_token, remember);
      setUser(data.user);
      return data.user;
    },
    []
  );

  const logout = useCallback(
    (redirectTo = "/") => {
      clearToken();
      setUser(null);
      router.push(redirectTo);
    },
    [router]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
