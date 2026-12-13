import { describe, expect, it } from "vitest";
import { DISCLAIMER, buildDocument, emptyDraft, pdfFileName, type Block, type Template } from "./document";

const template: Template = {
  id: "csa",
  name: "Cloud Service Agreement",
  description: "",
  roles: ["Customer", "Provider"],
  fields: ["Governing Law", "Subscription Period"],
  clauses: [
    { level: 0, label: "1.", runs: [{ text: "Service", bold: true }] },
    { level: 1, label: "1.1", runs: [{ text: "Customer", ref: true }, { text: " may use it." }] },
  ],
};

function field(blocks: Block[], label: string) {
  return blocks.find((b) => b.type === "field" && b.label === label);
}

describe("buildDocument", () => {
  it("shows placeholders for everything still missing", () => {
    const blocks = buildDocument(template, emptyDraft("csa"));
    expect(field(blocks, "Customer")).toMatchObject({ runs: [{ text: "[Customer company]", missing: true }] });
    expect(field(blocks, "Governing Law")).toMatchObject({ runs: [{ text: "[Governing Law]", missing: true }] });
  });

  it("fills in field values and party companies", () => {
    const draft = emptyDraft("csa");
    draft.fields["Governing Law"] = " Delaware ";
    draft.parties[1].company = "Acme Cloud Inc.";
    const blocks = buildDocument(template, draft);
    expect(field(blocks, "Governing Law")).toMatchObject({ runs: [{ text: "Delaware" }] });
    expect(field(blocks, "Provider")).toMatchObject({ runs: [{ text: "Acme Cloud Inc." }] });
  });

  it("always starts with the draft disclaimer", () => {
    const [first] = buildDocument(template, emptyDraft("csa"));
    expect(first).toEqual({ type: "disclaimer", text: DISCLAIMER });
    expect(DISCLAIMER).toMatch(/^DRAFT - SUBJECT TO LEGAL REVIEW/);
  });

  it("puts the title first, then the cover page, signatures, and the standard terms", () => {
    const blocks = buildDocument(template, emptyDraft("csa"));
    expect(blocks[1]).toEqual({ type: "title", text: "Cloud Service Agreement" });
    const types = blocks.map((b) => b.type);
    expect(types.indexOf("signatures")).toBeLessThan(types.indexOf("clause"));
    expect(blocks.filter((b) => b.type === "clause")).toEqual([
      { type: "clause", ...template.clauses[0] },
      { type: "clause", ...template.clauses[1] },
    ]);
    expect(blocks.find((b) => b.type === "signatures")).toMatchObject({ roles: ["Customer", "Provider"] });
  });
});

describe("pdfFileName", () => {
  it("uses the document name and the party companies", () => {
    const draft = emptyDraft("csa");
    draft.parties[0].company = "Big Co, Inc.";
    draft.parties[1].company = "Acme";
    expect(pdfFileName(template, draft)).toBe("Cloud-Service-Agreement_Big-Co-Inc_Acme.pdf");
  });
});
