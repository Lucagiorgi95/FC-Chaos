import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { RulesView } from "@/components/rules/rules-view";

export const metadata: Metadata = { title: "Regole · FC Chaos" };

export default function RegolePage() {
  return (
    <HydrationGate>
      <RulesView />
    </HydrationGate>
  );
}
