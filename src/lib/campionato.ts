/**
 * Regole economiche legate al campionato della carriera: tetto agli stipendi
 * e cifre degli imprevisti calibrate sull'importanza della lega.
 */
import type { Campionato, Rng } from "@/types";

/** Stipendio massimo settimanale per singolo giocatore; null = nessun limite. */
export const STIPENDIO_MAX: Record<Campionato, number | null> = {
  "Serie A": null,
  "Serie B": 15_000,
  "Serie C": 5_000,
  "Serie D": 1_500,
};

interface Fascia {
  min: number;
  max: number;
  /** Le cifre estratte sono multipli di questo passo (numeri "tondi"). */
  passo: number;
}

/** Cifre di mercato e bilancio ({CIFRA_M}), in euro. In Serie A restano 5–50M €. */
export const FASCIA_CIFRA: Record<Campionato, Fascia> = {
  "Serie A": { min: 5_000_000, max: 50_000_000, passo: 1_000_000 },
  "Serie B": { min: 1_000_000, max: 10_000_000, passo: 500_000 },
  "Serie C": { min: 100_000, max: 1_000_000, passo: 50_000 },
  "Serie D": { min: 10_000, max: 100_000, passo: 5_000 },
};

/** Stipendi settimanali ({STIPENDIO}), in euro: mai sopra il tetto del campionato. */
export const FASCIA_STIPENDIO: Record<Campionato, Fascia> = {
  "Serie A": { min: 20_000, max: 200_000, passo: 5_000 },
  "Serie B": { min: 5_000, max: 15_000, passo: 500 },
  "Serie C": { min: 1_500, max: 5_000, passo: 250 },
  "Serie D": { min: 300, max: 1_500, passo: 50 },
};

function estrai({ min, max, passo }: Fascia, rng: Rng): number {
  const passi = Math.floor((max - min) / passo);
  return min + Math.min(passi, Math.floor(rng() * (passi + 1))) * passo;
}

/** 1500 → "1.500" (separatore delle migliaia sempre presente). */
function migliaia(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Cifra compatta: 12M €, 1,5M €, 350K €. */
export function formattaCifra(euro: number): string {
  if (euro >= 1_000_000) return `${String(euro / 1_000_000).replace(".", ",")}M €`;
  return `${migliaia(euro / 1_000)}K €`;
}

/** Stipendio settimanale per esteso: "1.500 € a settimana". */
export function formattaStipendio(euro: number): string {
  return `${migliaia(euro)} € a settimana`;
}

export function estraiCifra(campionato: Campionato, rng: Rng = Math.random): number {
  return estrai(FASCIA_CIFRA[campionato], rng);
}

/**
 * `tetto`: limite ulteriore (es. stipendi bloccati dal presidente). La fascia
 * viene tagliata lì, così la cifra non lo supera mai.
 */
export function estraiStipendio(campionato: Campionato, rng: Rng = Math.random, tetto: number | null = null): number {
  const fascia = FASCIA_STIPENDIO[campionato];
  if (tetto === null || tetto >= fascia.max) return estrai(fascia, rng);
  const max = Math.floor(tetto / fascia.passo) * fascia.passo;
  // Blocco sotto la fascia o sotto il passo: si usa esattamente il blocco.
  if (max < fascia.min || max <= 0) return tetto;
  return estrai({ ...fascia, max }, rng);
}
