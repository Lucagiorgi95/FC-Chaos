/**
 * Parser del Bulk Import della rosa.
 * Formato: una riga per giocatore → `Nome, Ruolo, Età, OVR`
 * Separatori accettati: virgola, punto e virgola o tabulazione.
 * Righe vuote e righe che iniziano con `#` vengono ignorate.
 */
import type { NuovoGiocatore, Ruolo } from "@/types";
import { ETA_MAX, ETA_MIN, OVERALL_MAX, OVERALL_MIN } from "@/lib/validation";

export interface ErroreRiga {
  /** Numero di riga (1-based) nel testo incollato. */
  riga: number;
  contenuto: string;
  messaggio: string;
}

export interface EsitoBulkImport {
  giocatori: NuovoGiocatore[];
  errori: ErroreRiga[];
}

const ALIAS_RUOLO: Record<string, Ruolo> = {
  POR: "POR", P: "POR", GK: "POR", PORTIERE: "POR",
  DIF: "DIF", D: "DIF", DEF: "DIF", DC: "DIF", TD: "DIF", TS: "DIF", DIFENSORE: "DIF",
  CEN: "CEN", C: "CEN", CC: "CEN", MED: "CEN", MID: "CEN", CENTROCAMPISTA: "CEN",
  ATT: "ATT", A: "ATT", ST: "ATT", FW: "ATT", PUNTA: "ATT", ATTACCANTE: "ATT",
};

export function parseRuolo(raw: string): Ruolo | null {
  return ALIAS_RUOLO[raw.trim().toUpperCase()] ?? null;
}

function parseIntero(raw: string): number | null {
  const t = raw.trim();
  return /^\d+$/.test(t) ? Number(t) : null;
}

/** Interpreta una singola riga. Restituisce il giocatore o un messaggio d'errore. */
export function parseRiga(riga: string): NuovoGiocatore | string {
  const campi = riga.split(/[,;\t]/).map((c) => c.trim());
  if (campi.length !== 4) {
    return `Attesi 4 campi (Nome, Ruolo, Età, OVR), trovati ${campi.length}.`;
  }
  const [nome, ruoloRaw, etaRaw, ovrRaw] = campi;
  if (!nome) return "Nome mancante.";
  const ruolo = parseRuolo(ruoloRaw);
  if (!ruolo) return `Ruolo «${ruoloRaw}» non valido: usa POR, DIF, CEN o ATT.`;
  const eta = parseIntero(etaRaw);
  if (eta === null || eta < ETA_MIN || eta > ETA_MAX) {
    return `Età «${etaRaw}» non valida: intero tra ${ETA_MIN} e ${ETA_MAX}.`;
  }
  const overall = parseIntero(ovrRaw);
  if (overall === null || overall < OVERALL_MIN || overall > OVERALL_MAX) {
    return `OVR «${ovrRaw}» non valido: intero tra ${OVERALL_MIN} e ${OVERALL_MAX}.`;
  }
  return { nome, ruolo, eta, overall };
}

export function parseBulkRoster(testo: string): EsitoBulkImport {
  const giocatori: NuovoGiocatore[] = [];
  const errori: ErroreRiga[] = [];
  testo.split(/\r?\n/).forEach((linea, i) => {
    const contenuto = linea.trim();
    if (!contenuto || contenuto.startsWith("#")) return;
    const r = parseRiga(contenuto);
    if (typeof r === "string") errori.push({ riga: i + 1, contenuto, messaggio: r });
    else giocatori.push(r);
  });
  return { giocatori, errori };
}
