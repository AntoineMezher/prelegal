"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  buildDocument,
  emptyDraft,
  pdfFileName,
  type Block,
  type ChatMessage,
  type Draft,
  type SavedDocument,
  type Template,
  type TemplateSummary,
} from "@/lib/document";
import { actionButton, card } from "@/lib/ui";
import ChatPanel from "./ChatPanel";
import DocumentPreview from "./DocumentPreview";

const GREETING: ChatMessage = {
  role: "assistant",
  content:
    "Hi! I'm your Prelegal assistant. I can draft common business agreements such as NDAs, cloud service, " +
    "data processing and partnership agreements. What would you like to put in place, and with whom?",
};

/** Shown before a document is chosen: what the assistant can draft. */
function SupportedDocuments() {
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  useEffect(() => {
    api<TemplateSummary[]>("/api/templates").then(setTemplates);
  }, []);
  return (
    <div>
      <h2 className="text-lg font-semibold text-navy">Documents you can draft</h2>
      <p className="mt-1 text-sm text-muted">Tell the assistant which one you need. Your document will appear here.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {templates.map((t) => (
          <li key={t.id} className="rounded-md border border-zinc-200 p-3">
            <p className="text-sm font-medium text-navy">{t.name}</p>
            <p className="mt-1 text-xs text-muted">{t.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Renders the PDF in the browser and saves it. The PDF library is loaded only on first click. */
async function downloadPdf(title: string, blocks: Block[], fileName: string) {
  const [{ pdf }, { default: DocumentPdf }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./DocumentPdf"),
  ]);
  const blob = await pdf(<DocumentPdf title={title} blocks={blocks} />).toBlob();
  const url = URL.createObjectURL(blob);
  // Some browsers only follow a download link that is attached to the page.
  const link = Object.assign(document.createElement("a"), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Saves the draft and its chat: creates the document the first time, updates it afterwards. */
function saveDocument(id: number | null, draft: Draft, messages: ChatMessage[]): Promise<SavedDocument> {
  const json = { draft, messages };
  return id === null
    ? api<SavedDocument>("/api/documents", { json })
    : api<SavedDocument>(`/api/documents/${id}`, { method: "PUT", json });
}

export default function DraftingWorkspace({ savedId }: { savedId: number | null }) {
  const [documentId, setDocumentId] = useState(savedId);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [template, setTemplate] = useState<Template | null>(null);
  const [busy, setBusy] = useState(savedId !== null);
  const [error, setError] = useState<string | null>(null);
  const [pdfStatus, setPdfStatus] = useState<"idle" | "working" | "error">("idle");
  const router = useRouter();

  // Reopen a saved document.
  useEffect(() => {
    if (savedId === null) return;
    api<SavedDocument>(`/api/documents/${savedId}`).then(
      (saved) => {
        setMessages(saved.messages);
        setDraft(saved.draft);
        setBusy(false);
      },
      (e: Error) => setError(e.message),
    );
  }, [savedId]);

  // Load the template whenever the chat settles on a (different) document.
  useEffect(() => {
    if (!draft.document_id || draft.document_id === template?.id) return;
    api<Template>(`/api/templates/${draft.document_id}`).then(setTemplate, (e: Error) => setError(e.message));
  }, [draft.document_id, template?.id]);

  const blocks = useMemo(() => (template ? buildDocument(template, draft) : null), [template, draft]);

  async function send(text: string) {
    const history = [...messages, { role: "user" as const, content: text }];
    setMessages(history);
    setBusy(true);
    setError(null);
    try {
      const response = await api<{ reply: string; draft: Draft }>("/api/chat", {
        json: { draft, messages: history },
      });
      const conversation: ChatMessage[] = [...history, { role: "assistant", content: response.reply }];
      setMessages(conversation);
      setDraft(response.draft);
      // Save to the user's history once the chat has settled on a document.
      if (response.draft.document_id) {
        const saved = await saveDocument(documentId, response.draft, conversation);
        setDocumentId(saved.id);
        // Put the id in the URL, so a reload reopens this draft and "New document" (/draft/) starts afresh.
        if (documentId === null) router.replace(`/draft/?id=${saved.id}`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload() {
    if (!template || !blocks) return;
    setPdfStatus("working");
    try {
      await downloadPdf(template.name, blocks, pdfFileName(template, draft));
      setPdfStatus("idle");
    } catch (e) {
      console.error("PDF generation failed", e);
      setPdfStatus("error");
    }
  }

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(340px,440px)_1fr]">
      <aside className="flex h-[70vh] flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white lg:sticky lg:top-6 lg:h-[calc(100vh-8rem)]">
        <h2 className="border-b border-zinc-200 px-4 py-3 text-sm font-semibold text-navy">Drafting assistant</h2>
        <ChatPanel messages={messages} onSend={send} busy={busy} error={error} />
      </aside>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            Live preview. Highlighted <span className="rounded bg-accent/20 px-1 text-amber-900">[fields]</span> still
            need filling in.
          </p>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!blocks || pdfStatus === "working"}
            className={`${actionButton} shrink-0`}
          >
            {pdfStatus === "working" ? "Preparing PDF..." : "Download PDF"}
          </button>
        </div>
        {pdfStatus === "error" && (
          <p role="alert" className="text-sm text-red-700">
            Sorry, the PDF could not be created. Please try again.
          </p>
        )}
        <div className={`${card} p-10`}>
          {blocks ? <DocumentPreview blocks={blocks} /> : <SupportedDocuments />}
        </div>
      </section>
    </div>
  );
}
