import { formatDate, type NdaFormData, type Party } from "./form";

/**
 * A renderer-neutral description of the finished NDA.
 * NdaPreview turns it into HTML and NdaPdf turns it into a PDF, so both always match.
 */

/** A run of text with one style. */
export type Inline = {
  text: string;
  bold?: boolean;
  /** A Cover Page term referenced from the Standard Terms, e.g. "Purpose". */
  ref?: boolean;
  /** A value the user has not filled in yet, shown as "[Governing Law]". */
  missing?: boolean;
  href?: string;
};

export type Block =
  | { type: "title"; text: string }
  | { type: "heading"; text: string }
  | { type: "paragraph"; runs: Inline[]; small?: boolean }
  | { type: "field"; label: string; runs: Inline[] }
  | { type: "clause"; number: number; runs: Inline[] }
  /** The signature table, with the sentence that introduces it (kept together on one page). */
  | { type: "signatures"; intro: string; parties: [Party, Party] };

export type NdaDocument = Block[];

/** Rows of the Cover Page signature table. Signature and Date stay blank for signing. */
export const SIGNATURE_ROWS: { label: string; value: (p: Party) => string }[] = [
  { label: "Signature", value: () => "" },
  { label: "Print Name", value: (p) => p.name },
  { label: "Title", value: (p) => p.title },
  { label: "Company", value: (p) => p.company },
  { label: "Notice Address", value: (p) => p.noticeAddress },
  { label: "Date", value: () => "" },
];

/** The parts of the two Mutual NDA templates that the app needs, parsed once at build time. */
export type NdaTemplates = {
  coverPageIntro: Inline[];
  coverPageFooter: Inline[];
  standardTermsTitle: string;
  clauses: Inline[][];
  standardTermsFooter: Inline[];
};

// ---------------------------------------------------------------------------
// Parsing the CommonPaper markdown
// ---------------------------------------------------------------------------

const INLINE_TOKEN =
  /\*\*(.+?)\*\*|<span class="coverpage_link">(.+?)<\/span>|\[(.+?)\]\((.+?)\)/g;

/** Splits one line of CommonPaper markdown into styled runs (bold, cover-page refs, links). */
export function parseInline(line: string): Inline[] {
  const runs: Inline[] = [];
  let last = 0;
  for (const match of line.matchAll(INLINE_TOKEN)) {
    if (match.index > last) runs.push({ text: line.slice(last, match.index) });
    const [, bold, ref, linkText, href] = match;
    if (bold !== undefined) runs.push({ text: bold, bold: true });
    else if (ref !== undefined) runs.push({ text: ref, ref: true });
    else runs.push({ text: linkText, href });
    last = match.index + match[0].length;
  }
  if (last < line.length) runs.push({ text: line.slice(last) });
  return runs;
}

function nonEmptyLines(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Mutual NDA template: could not find ${what}`);
  return value;
}

export function parseNdaTemplates(coverPageMd: string, standardTermsMd: string): NdaTemplates {
  const cover = nonEmptyLines(coverPageMd);
  const terms = nonEmptyLines(standardTermsMd);

  const clauses = terms
    .map((line) => line.match(/^(\d+)\.\s+(.*)$/))
    .filter((m): m is RegExpMatchArray => m !== null)
    .map((m) => parseInline(m[2]));
  if (clauses.length === 0) throw new Error("Mutual NDA template: no numbered clauses found");

  return {
    coverPageIntro: parseInline(
      required(cover.find((l) => l.startsWith("This Mutual Non-Disclosure Agreement")), "cover page intro"),
    ),
    // The license line is the last line of each template.
    coverPageFooter: parseInline(
      required(cover.findLast((l) => l.startsWith("Common Paper")), "cover page license line"),
    ),
    standardTermsTitle: required(terms.find((l) => l.startsWith("# ")), "standard terms title").slice(2),
    clauses,
    standardTermsFooter: parseInline(
      required(terms.findLast((l) => l.startsWith("Common Paper")), "standard terms license line"),
    ),
  };
}

// ---------------------------------------------------------------------------
// Building the filled-in document
// ---------------------------------------------------------------------------

/** The user's value, or a visible "[Label]" placeholder when it is blank. */
function value(text: string, placeholder: string): Inline[] {
  const trimmed = text.trim();
  return [trimmed ? { text: trimmed } : { text: `[${placeholder}]`, missing: true }];
}

function years(n: number): string {
  return `${n} year${n === 1 ? "" : "s"}`;
}

export function buildNdaDocument(templates: NdaTemplates, form: NdaFormData): NdaDocument {
  const mndaTerm =
    form.mndaTerm.kind === "expires"
      ? `Expires ${years(form.mndaTerm.years)} from Effective Date.`
      : "Continues until terminated in accordance with the terms of the MNDA.";

  const confidentialityTerm =
    form.confidentialityTerm.kind === "years"
      ? `${years(form.confidentialityTerm.years)} from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.`
      : "In perpetuity.";

  return [
    { type: "title", text: "Mutual Non-Disclosure Agreement" },
    { type: "heading", text: "Cover Page" },
    { type: "paragraph", runs: templates.coverPageIntro },
    { type: "field", label: "Purpose", runs: value(form.purpose, "Purpose") },
    {
      type: "field",
      label: "Effective Date",
      runs: form.effectiveDate
        ? [{ text: formatDate(form.effectiveDate) }]
        : [{ text: "[Effective Date]", missing: true }],
    },
    { type: "field", label: "MNDA Term", runs: [{ text: mndaTerm }] },
    { type: "field", label: "Term of Confidentiality", runs: [{ text: confidentialityTerm }] },
    { type: "field", label: "Governing Law", runs: value(form.governingLaw, "Governing Law") },
    { type: "field", label: "Jurisdiction", runs: value(form.jurisdiction, "Jurisdiction") },
    {
      type: "field",
      label: "MNDA Modifications",
      runs: [{ text: form.modifications.trim() || "None." }],
    },
    {
      type: "signatures",
      intro: "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
      parties: form.parties,
    },
    { type: "paragraph", runs: templates.coverPageFooter, small: true },
    { type: "heading", text: templates.standardTermsTitle },
    ...templates.clauses.map((runs, i): Block => ({ type: "clause", number: i + 1, runs })),
    { type: "paragraph", runs: templates.standardTermsFooter, small: true },
  ];
}
