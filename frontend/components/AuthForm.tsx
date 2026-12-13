"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { card, input, submitButton } from "@/lib/ui";
import { useUser, type User } from "@/lib/user";

const COPY = {
  signin: {
    title: "Sign in to Prelegal",
    button: "Sign in",
    switchText: "New to Prelegal?",
    switchLink: "Create an account",
    switchHref: "/signup/",
  },
  signup: {
    title: "Create your account",
    button: "Sign up",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    switchHref: "/signin/",
  },
};

export default function AuthForm({ mode }: { mode: "signin" | "signup" }) {
  const copy = COPY[mode];
  const { setUser } = useUser();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setUser(await api<User>(`/api/auth/${mode}`, { json: { email, password } }));
      router.push("/documents/");
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <form onSubmit={submit} className={`${card} w-full max-w-sm space-y-4 p-8`}>
        <h1 className="text-xl font-semibold text-navy">{copy.title}</h1>
        <label className="block">
          <span className="text-sm font-medium text-navy">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`${input} mt-1`}
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-navy">Password</span>
          <input
            type="password"
            required
            minLength={mode === "signup" ? 8 : undefined}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${input} mt-1`}
          />
          {mode === "signup" && <span className="mt-1 block text-xs text-muted">At least 8 characters.</span>}
        </label>
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${submitButton} w-full`}>
          {copy.button}
        </button>
        <p className="text-center text-sm text-muted">
          {copy.switchText}{" "}
          <Link href={copy.switchHref} className="font-medium text-primary hover:underline">
            {copy.switchLink}
          </Link>
        </p>
      </form>
    </main>
  );
}
