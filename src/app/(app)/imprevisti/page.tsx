import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { EventsView } from "@/components/events/events-view";

export const metadata: Metadata = { title: "Imprevisti · FC Chaos" };

export default function ImprevistiPage() {
  return (
    <HydrationGate>
      <EventsView />
    </HydrationGate>
  );
}
