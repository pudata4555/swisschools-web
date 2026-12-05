"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getToken, setToken, type Student } from "@/lib/auth-client";

type AuthValue = {
  student: Student | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Student>;
  logout: () => void;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setStudent(null);
      setLoading(false);
      return;
    }
    try {
      const d = await api<{ user: Student }>("/me", { auth: true });
      setStudent(d.user);
    } catch {
      setToken(null);
      setStudent(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const d = await api<{ token: string; user: Student }>("/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(d.token);
    setStudent(d.user);
    return d.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setStudent(null);
  }, []);

  return (
    <AuthContext.Provider value={{ student, loading, login, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
