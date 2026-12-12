import NdaCreator from "@/components/NdaCreator";
import { loadMutualNdaTemplates } from "@/lib/templates";

export default function Home() {
  const templates = loadMutualNdaTemplates();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-6 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Mutual NDA Creator</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Fill in the key terms and both parties. The agreement updates as you type; download it as a PDF when
          you&apos;re done. Based on the Common Paper Mutual NDA (CC BY 4.0).
        </p>
      </header>
      <NdaCreator templates={templates} />
    </main>
  );
}
