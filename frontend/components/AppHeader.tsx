"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { api } from "@/lib/api";
import { outlineButton } from "@/lib/ui";
import { useUser } from "@/lib/user";

export default function AppHeader() {
  const { user, setUser } = useUser();
  const router = useRouter();

  async function signOut() {
    await api("/api/auth/signout", { method: "POST" });
    // Clear the user in the same transition as the navigation, so a signed-in-only page never
    // renders signed out (it would redirect to /signin/ before "/" lands).
    startTransition(() => {
      router.push("/");
      setUser(null);
    });
  }

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="text-xl font-bold tracking-tight text-navy">
          Pre<span className="text-accent">legal</span>
        </Link>
        {user && (
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/documents/" className="font-medium text-navy hover:text-primary">
              My documents
            </Link>
            <Link href="/draft/" className="font-medium text-navy hover:text-primary">
              New document
            </Link>
            <span className="hidden text-muted sm:inline">{user.email}</span>
            <button type="button" onClick={signOut} className={outlineButton}>
              Sign out
            </button>
          </nav>
        )}
        {user === null && (
          <nav className="flex items-center gap-3 text-sm">
            <Link href="/signin/" className="font-medium text-navy hover:text-primary">
              Sign in
            </Link>
            <Link href="/signup/" className={outlineButton}>
              Sign up
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
