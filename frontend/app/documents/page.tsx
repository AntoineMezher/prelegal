"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { DocumentSummary } from "@/lib/document";
import { card, submitButton } from "@/lib/ui";
import { RequireUser } from "@/lib/user";

/** "2026-12-13 14:05:09" (UTC, from SQLite) -> local date and time. */
function formatTimestamp(utc: string): string {
  return new Date(utc.replace(" ", "T") + "Z").toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function DocumentList() {
  const [documents, setDocuments] = useState<DocumentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<DocumentSummary[]>("/api/documents").then(setDocuments, (e: Error) => setError(e.message));
  }, []);

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        {error}
      </p>
    );
  }
  if (!documents) return <p className="text-sm text-muted">Loading...</p>;
  if (documents.length === 0) {
    return (
      <div className={`${card} p-10 text-center`}>
        <p className="font-medium text-navy">No documents yet</p>
        <p className="mt-1 text-sm text-muted">Start a conversation with the assistant to draft your first one.</p>
      </div>
    );
  }
  return (
    <ul className={`${card} divide-y divide-zinc-200`}>
      {documents.map((doc) => (
        <li key={doc.id}>
          <Link href={`/draft/?id=${doc.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-zinc-50">
            <span className="font-medium text-navy">{doc.title}</span>
            <span className="shrink-0 text-sm text-muted">Last edited {formatTimestamp(doc.updated_at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DocumentsPage() {
  return (
    <RequireUser>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-navy">My documents</h1>
            <p className="mt-1 text-sm text-muted">Reopen a draft to keep working on it or download it again.</p>
          </div>
          <Link href="/draft/" className={submitButton}>
            New document
          </Link>
        </div>
        <DocumentList />
      </main>
    </RequireUser>
  );
}
