"use client";

import Link from "next/link";
import { card, submitButton, outlineButton } from "@/lib/ui";
import { useUser } from "@/lib/user";

const FEATURES = [
  {
    title: "Chat, don't fill in forms",
    text: "Describe your deal in plain language. The assistant asks the right questions and fills in the agreement.",
  },
  {
    title: "11 standard agreements",
    text: "NDAs, cloud service, data processing, professional services, partnership agreements and more.",
  },
  {
    title: "Ready to send",
    text: "Watch the document update as you talk, then download a clean PDF. Your drafts are saved for later.",
  },
];

export default function LandingPage() {
  const { user } = useUser();
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <p className="text-sm font-semibold tracking-wide text-primary uppercase">AI-assisted legal drafting</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-navy sm:text-5xl">
          Draft standard legal agreements in minutes
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
          Prelegal turns a short conversation into a complete agreement based on Common Paper&apos;s widely used
          standard terms.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {user ? (
            <Link href="/documents/" className={submitButton}>
              Go to my documents
            </Link>
          ) : (
            <>
              <Link href="/signup/" className={submitButton}>
                Get started free
              </Link>
              <Link href="/signin/" className={outlineButton}>
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-20 sm:grid-cols-3">
        {FEATURES.map((feature) => (
          <div key={feature.title} className={`${card} p-6`}>
            <div className="h-1 w-10 rounded bg-accent" />
            <h2 className="mt-4 font-semibold text-navy">{feature.title}</h2>
            <p className="mt-2 text-sm text-muted">{feature.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
