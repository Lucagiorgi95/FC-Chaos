import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { GeneratorView } from "@/components/generator/generator-view";

export const metadata: Metadata = { title: "Generatore · FC Chaos" };

export default function GeneratorePage() {
  return (
    <HydrationGate>
      <GeneratorView />
    </HydrationGate>
  );
}
