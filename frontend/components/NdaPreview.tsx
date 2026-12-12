import { SIGNATURE_ROWS, type Block, type Inline, type NdaDocument } from "@/lib/nda/document";
import type { Party } from "@/lib/nda/form";

function Runs({ runs }: { runs: Inline[] }) {
  return runs.map((run, i) => {
    if (run.href) {
      return (
        <a key={i} href={run.href} target="_blank" rel="noopener noreferrer" className="underline">
          {run.text}
        </a>
      );
    }
    if (run.missing) {
      return (
        <span key={i} className="rounded bg-amber-100 px-1 text-amber-800">
          {run.text}
        </span>
      );
    }
    if (run.ref) {
      return (
        <span key={i} className="font-semibold text-blue-800" title="Defined on the Cover Page">
          {run.text}
        </span>
      );
    }
    return run.bold ? <strong key={i}>{run.text}</strong> : <span key={i}>{run.text}</span>;
  });
}

function SignatureTable({ parties }: { parties: [Party, Party] }) {
  return (
    <table className="my-4 w-full border-collapse text-sm">
      <thead>
        <tr>
          <th className="w-1/4 border border-zinc-300 p-2" />
          <th className="border border-zinc-300 p-2">PARTY 1</th>
          <th className="border border-zinc-300 p-2">PARTY 2</th>
        </tr>
      </thead>
      <tbody>
        {SIGNATURE_ROWS.map((row) => (
          <tr key={row.label}>
            <th className="border border-zinc-300 p-2 text-left font-medium">{row.label}</th>
            {parties.map((party, i) => (
              <td key={i} className="h-10 border border-zinc-300 p-2 whitespace-pre-line">
                {row.value(party)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "title":
      return <h1 className="mb-4 text-center text-2xl font-bold">{block.text}</h1>;
    case "heading":
      return <h2 className="mt-8 mb-3 border-b border-zinc-300 pb-1 text-lg font-bold">{block.text}</h2>;
    case "paragraph":
      return (
        <p className={block.small ? "my-3 text-xs text-zinc-500" : "my-3"}>
          <Runs runs={block.runs} />
        </p>
      );
    case "field":
      return (
        <div className="my-3">
          <h3 className="font-semibold">{block.label}</h3>
          <p className="whitespace-pre-line">
            <Runs runs={block.runs} />
          </p>
        </div>
      );
    case "clause":
      return (
        <p className="my-3">
          {block.number}. <Runs runs={block.runs} />
        </p>
      );
    case "signatures":
      return (
        <>
          <p className="my-3">{block.intro}</p>
          <SignatureTable parties={block.parties} />
        </>
      );
  }
}

/** The filled-in NDA as it will appear in the PDF. */
export default function NdaPreview({ document }: { document: NdaDocument }) {
  return (
    <article className="font-serif text-[15px] leading-relaxed text-zinc-900">
      {document.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </article>
  );
}
