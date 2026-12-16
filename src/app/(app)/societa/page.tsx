import type { Metadata } from "next";
import { HydrationGate } from "@/components/hydration-gate";
import { SocietaView } from "@/components/societa/societa-view";

export const metadata: Metadata = { title: "Società · FC Chaos" };

export default function SocietaPage() {
  return (
    <HydrationGate>
      <SocietaView />
    </HydrationGate>
  );
}
