"use client";

import { useState, type ReactNode } from "react";
import { todayIso, type NdaFormData, type Party } from "@/lib/nda/form";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-800">{label}</span>
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
      <div className="mt-1">{children}</div>
    </label>
  );
}

/**
 * Number-of-years box. Keeps the raw text while typing (so the box can be cleared and retyped),
 * passes on every valid value, and snaps back to the last valid value on blur.
 */
function YearsInput({ value, onChange }: { value: number; onChange: (years: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  return (
    <input
      type="number"
      min={1}
      max={99}
      value={draft}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setDraft(e.target.value);
        const years = Number(e.target.value);
        if (Number.isInteger(years) && years >= 1 && years <= 99) onChange(years);
      }}
      onBlur={() => setDraft(String(value))}
      className="w-16 rounded-md border border-zinc-300 px-2 py-1 text-sm"
      aria-label="Number of years"
    />
  );
}

type Props = {
  form: NdaFormData;
  onChange: (update: (form: NdaFormData) => NdaFormData) => void;
};

export default function NdaForm({ form, onChange }: Props) {
  const set = <K extends keyof NdaFormData>(key: K, value: NdaFormData[K]) =>
    onChange((f) => ({ ...f, [key]: value }));

  const setParty = (index: 0 | 1, key: keyof Party, value: string) =>
    onChange((f) => {
      const parties: [Party, Party] = [{ ...f.parties[0] }, { ...f.parties[1] }];
      parties[index][key] = value;
      return { ...f, parties };
    });

  return (
    <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Agreement terms</h2>

        <Field label="Purpose" hint="How Confidential Information may be used">
          <textarea
            rows={3}
            value={form.purpose}
            onChange={(e) => set("purpose", e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field label="Effective Date">
          <div className="flex gap-2">
            <input
              type="date"
              value={form.effectiveDate}
              onChange={(e) => set("effectiveDate", e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => set("effectiveDate", todayIso())}
              className="rounded-md border border-zinc-300 px-3 text-sm hover:bg-zinc-100"
            >
              Today
            </button>
          </div>
        </Field>

        <fieldset>
          <legend className="text-sm font-medium text-zinc-800">MNDA Term</legend>
          <span className="block text-xs text-zinc-500">The length of this MNDA</span>
          <div className="mt-2 space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={form.mndaTerm.kind === "expires"}
                onChange={() => set("mndaTerm", { ...form.mndaTerm, kind: "expires" })}
              />
              Expires
              <YearsInput
                value={form.mndaTerm.years}
                onChange={(years) => set("mndaTerm", { kind: "expires", years })}
              />
              year(s) from the Effective Date
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={form.mndaTerm.kind === "untilTerminated"}
                onChange={() => set("mndaTerm", { ...form.mndaTerm, kind: "untilTerminated" })}
              />
              Continues until terminated
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-zinc-800">Term of Confidentiality</legend>
          <span className="block text-xs text-zinc-500">How long Confidential Information is protected</span>
          <div className="mt-2 space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={form.confidentialityTerm.kind === "years"}
                onChange={() => set("confidentialityTerm", { ...form.confidentialityTerm, kind: "years" })}
              />
              <YearsInput
                value={form.confidentialityTerm.years}
                onChange={(years) => set("confidentialityTerm", { kind: "years", years })}
              />
              year(s) from the Effective Date
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={form.confidentialityTerm.kind === "perpetual"}
                onChange={() => set("confidentialityTerm", { ...form.confidentialityTerm, kind: "perpetual" })}
              />
              In perpetuity
            </label>
          </div>
        </fieldset>

        <Field label="Governing Law" hint="State whose laws govern the MNDA, e.g. Delaware">
          <input value={form.governingLaw} onChange={(e) => set("governingLaw", e.target.value)} className={inputClass} />
        </Field>

        <Field label="Jurisdiction" hint="City or county and state whose courts hear disputes, e.g. New Castle, DE">
          <input value={form.jurisdiction} onChange={(e) => set("jurisdiction", e.target.value)} className={inputClass} />
        </Field>

        <Field label="MNDA Modifications" hint="Optional changes to the Standard Terms">
          <textarea
            rows={2}
            value={form.modifications}
            onChange={(e) => set("modifications", e.target.value)}
            className={inputClass}
          />
        </Field>
      </section>

      {([0, 1] as const).map((index) => (
        <section key={index} className="space-y-3">
          <h2 className="text-base font-semibold">Party {index + 1}</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Print Name">
              <input
                value={form.parties[index].name}
                onChange={(e) => setParty(index, "name", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Title">
              <input
                value={form.parties[index].title}
                onChange={(e) => setParty(index, "title", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Company">
            <input
              value={form.parties[index].company}
              onChange={(e) => setParty(index, "company", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Notice Address" hint="Email or postal address">
            <input
              value={form.parties[index].noticeAddress}
              onChange={(e) => setParty(index, "noticeAddress", e.target.value)}
              className={inputClass}
            />
          </Field>
        </section>
      ))}
    </form>
  );
}
