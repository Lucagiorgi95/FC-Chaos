import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { HistoryView } from "@/components/history/history-view";

export const metadata: Metadata = { title: "Storico & Vincoli · FC Chaos" };

export default function StoricoPage() {
  return (
    <HydrationGate>
      <HistoryView />
    </HydrationGate>
  );
}
