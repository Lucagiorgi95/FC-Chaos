import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { RosterView } from "@/components/roster/roster-view";

export const metadata: Metadata = { title: "La Mia Rosa · FC Chaos" };

export default function RosaPage() {
  return (
    <HydrationGate>
      <RosterView />
    </HydrationGate>
  );
}
