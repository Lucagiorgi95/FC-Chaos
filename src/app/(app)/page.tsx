import { HydrationGate } from "@/components/hydration-gate";
import { GeneratorView } from "@/components/generator/generator-view";

export default function GeneratorePage() {
  return (
    <HydrationGate>
      <GeneratorView />
    </HydrationGate>
  );
}
