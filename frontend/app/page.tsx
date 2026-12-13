import DraftingWorkspace from "@/components/DraftingWorkspace";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-navy">Draft a legal agreement</h1>
        <p className="mt-1 text-sm text-muted">
          Chat with the assistant to choose a document and fill it in. The document updates as you go; download it
          as a PDF when you&apos;re done. Based on Common Paper standard agreements (CC BY 4.0).
        </p>
      </header>
      <DraftingWorkspace />
    </main>
  );
}
