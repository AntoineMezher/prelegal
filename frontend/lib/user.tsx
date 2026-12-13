"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

export type User = { id: number; email: string };

/** undefined while the session is being checked, null when signed out. */
type UserState = { user: User | null | undefined; setUser: (user: User | null) => void };

const UserContext = createContext<UserState>({ user: undefined, setUser: () => {} });

/** Checks the session cookie once (GET /api/auth/me) and shares the signed-in user with every page. */
export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    api<User>("/api/auth/me").then(setUser, () => setUser(null));
  }, []);
  return <UserContext.Provider value={{ user, setUser }}>{children}</UserContext.Provider>;
}

export function useUser() {
  return useContext(UserContext);
}

/** Renders its children only for a signed-in user; sends everyone else to the sign-in page. */
export function RequireUser({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const router = useRouter();
  useEffect(() => {
    if (user === null) router.replace("/signin/");
  }, [user, router]);
  return user ? children : <p className="p-8 text-sm text-muted">Loading...</p>;
}
