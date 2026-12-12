"use client";

import { useMemo, useState } from "react";
import { buildNdaDocument, type NdaDocument, type NdaTemplates } from "@/lib/nda/document";
import { defaultNdaFormData, type NdaFormData } from "@/lib/nda/form";
import NdaForm from "./NdaForm";
import NdaPreview from "./NdaPreview";

function pdfFileName(form: NdaFormData): string {
  const companies = form.parties
    .map((p) => p.company.trim().replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean);
  return ["Mutual-NDA", ...companies].join("_") + ".pdf";
}

/** Renders the PDF in the browser and saves it. The PDF library is loaded only on first click. */
async function downloadPdf(nda: NdaDocument, fileName: string) {
  const [{ pdf }, { default: NdaPdf }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./NdaPdf"),
  ]);
  const blob = await pdf(<NdaPdf document={nda} />).toBlob();
  const url = URL.createObjectURL(blob);
  // Some browsers only follow a download link that is attached to the page.
  const link = Object.assign(document.createElement("a"), { href: url, download: fileName });
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function NdaCreator({ templates }: { templates: NdaTemplates }) {
  const [form, setForm] = useState<NdaFormData>(defaultNdaFormData);
  const [status, setStatus] = useState<"idle" | "working" | "error">("idle");
  const nda = useMemo(() => buildNdaDocument(templates, form), [templates, form]);

  async function handleDownload() {
    setStatus("working");
    try {
      await downloadPdf(nda, pdfFileName(form));
      setStatus("idle");
    } catch (error) {
      console.error("PDF generation failed", error);
      setStatus("error");
    }
  }

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(340px,420px)_1fr]">
      <aside className="rounded-lg border border-zinc-200 bg-white p-5 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <NdaForm form={form} onChange={setForm} />
      </aside>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-zinc-600">
            Preview. Highlighted <span className="rounded bg-amber-100 px-1 text-amber-800">[fields]</span> still
            need filling in.
          </p>
          <button
            type="button"
            onClick={handleDownload}
            disabled={status === "working"}
            className="shrink-0 rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {status === "working" ? "Preparing PDF…" : "Download PDF"}
          </button>
        </div>
        {status === "error" && (
          <p role="alert" className="text-sm text-red-700">
            Sorry, the PDF could not be created. Please try again.
          </p>
        )}
        <div className="rounded-lg border border-zinc-200 bg-white p-10 shadow-sm">
          <NdaPreview document={nda} />
        </div>
      </section>
    </div>
  );
}
