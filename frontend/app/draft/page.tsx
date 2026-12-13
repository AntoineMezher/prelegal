"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import DraftingWorkspace from "@/components/DraftingWorkspace";
import { RequireUser } from "@/lib/user";

/** Reads ?id= to reopen a saved document; no id starts a new one. */
function Workspace() {
  const id = useSearchParams().get("id");
  // A new key remounts the workspace, so "New document" starts from a clean slate.
  return <DraftingWorkspace key={id ?? "new"} savedId={id ? Number(id) : null} />;
}

export default function DraftPage() {
  return (
    <RequireUser>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-navy">Draft a legal agreement</h1>
          <p className="mt-1 text-sm text-muted">
            Chat with the assistant to choose a document and fill it in. Your draft is saved as you go; download it as
            a PDF when you&apos;re done.
          </p>
        </header>
        <Suspense fallback={<p className="text-sm text-muted">Loading...</p>}>
          <Workspace />
        </Suspense>
      </main>
    </RequireUser>
  );
}
