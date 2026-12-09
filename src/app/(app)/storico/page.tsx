import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Storico & Vincoli · FC Chaos" };

export default function StoricoPage() {
  return <PageHeader kicker="Carriera" titolo="Storico & Vincoli" descrizione="In arrivo." />;
}
