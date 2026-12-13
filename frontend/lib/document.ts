/**
 * The document model. Templates come from the backend (/api/templates/{id}); the draft holds what
 * the chat has filled in. buildDocument turns both into renderer-neutral blocks, which
 * DocumentPreview renders as HTML and DocumentPdf as a PDF, so both always match.
 */

/** A run of text with one style. */
export type Run = {
  text: string;
  bold?: boolean;
  /** A Cover Page term referenced from the Standard Terms, e.g. "Purpose". */
  ref?: boolean;
  href?: string | null;
  /** A value nobody has filled in yet, shown as "[Governing Law]". */
  missing?: boolean;
};

export type Clause = { level: number; label: string; runs: Run[] };

export type Template = {
  id: string;
  name: string;
  description: string;
  roles: [string, string];
  fields: string[];
  clauses: Clause[];
};

export type Party = { company: string; name: string; title: string; notice_address: string };

export type Draft = {
  document_id: string | null;
  fields: Record<string, string>;
  parties: [Party, Party];
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** API shapes: GET /api/templates, and the saved documents under /api/documents. */
export type TemplateSummary = { id: string; name: string; description: string };
export type DocumentSummary = { id: number; title: string; document_id: string | null; updated_at: string };
export type SavedDocument = DocumentSummary & { draft: Draft; messages: ChatMessage[] };

const emptyParty: Party = { company: "", name: "", title: "", notice_address: "" };

export function emptyDraft(documentId: string | null = null): Draft {
  return { document_id: documentId, fields: {}, parties: [{ ...emptyParty }, { ...emptyParty }] };
}

export type Block =
  | { type: "disclaimer"; text: string }
  | { type: "title"; text: string }
  | { type: "heading"; text: string }
  | { type: "paragraph"; runs: Run[]; small?: boolean }
  | { type: "field"; label: string; runs: Run[] }
  | { type: "clause"; level: number; label: string; runs: Run[] }
  /** The signature table, with the sentence that introduces it (kept together on one page). */
  | { type: "signatures"; intro: string; roles: [string, string]; parties: [Party, Party] };

/** Rows of the signature table. Signature and Date stay blank for signing. */
export const SIGNATURE_ROWS: { label: string; value: (p: Party) => string }[] = [
  { label: "Signature", value: () => "" },
  { label: "Print Name", value: (p) => p.name },
  { label: "Title", value: (p) => p.title },
  { label: "Company", value: (p) => p.company },
  { label: "Notice Address", value: (p) => p.notice_address },
  { label: "Date", value: () => "" },
];

/** The user's value, or a visible "[Label]" placeholder when it is blank. */
function value(text: string | undefined, placeholder: string): Run[] {
  const trimmed = text?.trim();
  return [trimmed ? { text: trimmed } : { text: `[${placeholder}]`, missing: true }];
}

export const DISCLAIMER =
  "DRAFT - SUBJECT TO LEGAL REVIEW. This document was prepared with AI assistance and must be reviewed by a " +
  "qualified lawyer before it is signed or relied on.";

export function buildDocument(template: Template, draft: Draft): Block[] {
  return [
    { type: "disclaimer", text: DISCLAIMER },
    { type: "title", text: template.name },
    { type: "heading", text: "Cover Page" },
    {
      type: "paragraph",
      runs: [
        {
          text: `This ${template.name} consists of this Cover Page and the Standard Terms below. The terms set out on this Cover Page apply wherever the Standard Terms refer to them.`,
        },
      ],
    },
    ...template.roles.map(
      (role, i): Block => ({ type: "field", label: role, runs: value(draft.parties[i].company, `${role} company`) }),
    ),
    ...template.fields.map((name): Block => ({ type: "field", label: name, runs: value(draft.fields[name], name) })),
    {
      type: "signatures",
      intro: `By signing this Cover Page, each party agrees to enter into this ${template.name}.`,
      roles: template.roles,
      parties: draft.parties,
    },
    { type: "heading", text: "Standard Terms" },
    ...template.clauses.map((clause): Block => ({ type: "clause", ...clause })),
    {
      type: "paragraph",
      small: true,
      runs: [
        { text: `Based on the Common Paper ${template.name} standard terms, free to use under ` },
        { text: "CC BY 4.0", href: "https://creativecommons.org/licenses/by/4.0/" },
        { text: "." },
      ],
    },
  ];
}

export function pdfFileName(template: Template, draft: Draft): string {
  const companies = draft.parties
    .map((p) => p.company.trim().replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean);
  return [template.name.replace(/\s+/g, "-"), ...companies].join("_") + ".pdf";
}
