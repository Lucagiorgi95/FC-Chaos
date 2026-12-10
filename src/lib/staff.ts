import type { Campionato, Carriera } from "@/types";

/** Ruoli dello staff soggetti alla regola delle stelle. */
export const RUOLI_STAFF = ["Osservatori", "Preparatori"] as const;
export type RuoloStaff = (typeof RUOLI_STAFF)[number];

export interface FasciaStelle {
  min: number;
  max: number;
}

/** Stelle ammesse per osservatori e preparatori: più il campionato è importante, più stelle. */
export const STELLE_PER_CAMPIONATO: Record<Campionato, FasciaStelle> = {
  "Serie A": { min: 4, max: 5 },
  "Serie B": { min: 3, max: 4 },
  "Serie C": { min: 2, max: 3 },
  "Serie D": { min: 1, max: 2 },
};

export const CAMPIONATO_DEFAULT: Campionato = "Serie A";

export function campionatoDi(c: Pick<Carriera, "campionato">): Campionato {
  return c.campionato ?? CAMPIONATO_DEFAULT;
}

export function fasciaStelle(campionato: Campionato): FasciaStelle {
  return STELLE_PER_CAMPIONATO[campionato];
}

/** true se un membro dello staff con queste stelle si può ingaggiare in quel campionato. */
export function stelleAmmesse(campionato: Campionato, stelle: number): boolean {
  const { min, max } = fasciaStelle(campionato);
  return stelle >= min && stelle <= max;
}
