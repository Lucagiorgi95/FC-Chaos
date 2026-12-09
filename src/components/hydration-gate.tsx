"use client";

import type { ReactNode } from "react";
import { useHasHydrated } from "@/store/useChaosStore";
import { ViewSkeleton } from "@/components/page-header";

/**
 * Mostra uno skeleton finché lo stato persistito non è stato caricato:
 * evita di renderizzare per un istante i dati di default al posto di
 * quelli dell'utente.
 */
export function HydrationGate({ children }: { children: ReactNode }) {
  return useHasHydrated() ? <>{children}</> : <ViewSkeleton />;
}
