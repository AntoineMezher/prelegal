/** Everything the user can fill in on the Mutual NDA cover page. */
export type Party = {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
};

export type NdaFormData = {
  purpose: string;
  /** ISO date (yyyy-mm-dd) as produced by <input type="date">; empty if not chosen. */
  effectiveDate: string;
  /** `years` is kept even while the other option is selected, so switching back restores it. */
  mndaTerm: { kind: "expires" | "untilTerminated"; years: number };
  confidentialityTerm: { kind: "years" | "perpetual"; years: number };
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  parties: [Party, Party];
};

const emptyParty: Party = { name: "", title: "", company: "", noticeAddress: "" };

/** Defaults mirror the pre-selected options in templates/Mutual-NDA-coverpage.md. */
export const defaultNdaFormData: NdaFormData = {
  purpose: "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: { kind: "expires", years: 1 },
  confidentialityTerm: { kind: "years", years: 1 },
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  parties: [{ ...emptyParty }, { ...emptyParty }],
};

/** Today's date as yyyy-mm-dd in the user's local time zone. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** "2026-12-12" -> "December 12, 2026". */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
