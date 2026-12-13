import DraftingWorkspace from "@/components/DraftingWorkspace";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-navy">Mutual NDA Creator</h1>
        <p className="mt-1 text-sm text-muted">
          Chat with the assistant to fill in your agreement. The document updates as you go; download it as a PDF
          when you&apos;re done. Based on the Common Paper Mutual NDA (CC BY 4.0).
        </p>
      </header>
      <DraftingWorkspace />
    </main>
  );
}
