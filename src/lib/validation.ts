/**
 * Validazione runtime dei dati provenienti dall'esterno (backup JSON,
 * LocalStorage di versioni precedenti). Nessuna dipendenza esterna.
 */
import {
  CATEGORIE,
  GRAVITA,
  RUOLI,
  type BackupFile,
  type Carriera,
  type Categoria,
  type Giocatore,
  type Gravita,
  type Imprevisto,
  type Ruolo,
  type VoceStorico,
} from "@/types";

export type Esito<T> = { ok: true; dati: T } | { ok: false; errore: string };

type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNonEmptyStr = (v: unknown): v is string => isStr(v) && v.trim().length > 0;
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

export const isRuolo = (v: unknown): v is Ruolo => (RUOLI as readonly unknown[]).includes(v);
export const isCategoria = (v: unknown): v is Categoria =>
  (CATEGORIE as readonly unknown[]).includes(v);
export const isGravita = (v: unknown): v is Gravita => (GRAVITA as readonly unknown[]).includes(v);

export const OVERALL_MIN = 1;
export const OVERALL_MAX = 99;
export const ETA_MIN = 14;
export const ETA_MAX = 50;

export function isGiocatore(v: unknown): v is Giocatore {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isNonEmptyStr(v.nome) &&
    isRuolo(v.ruolo) &&
    isInt(v.overall) &&
    v.overall >= OVERALL_MIN &&
    v.overall <= OVERALL_MAX &&
    isInt(v.eta) &&
    v.eta >= ETA_MIN &&
    v.eta <= ETA_MAX &&
    typeof v.disponibile === "boolean"
  );
}

export function isImprevisto(v: unknown): v is Imprevisto {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isNonEmptyStr(v.titolo) &&
    isNonEmptyStr(v.descrizione) &&
    isCategoria(v.categoria) &&
    isGravita(v.gravita)
  );
}

export function isVoceStorico(v: unknown): v is VoceStorico {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isStr(v.imprevistoId) &&
    isNonEmptyStr(v.titolo) &&
    isStr(v.testo) &&
    isCategoria(v.categoria) &&
    isGravita(v.gravita) &&
    (v.stato === "In Corso" || v.stato === "Completato") &&
    isStr(v.accettatoIl)
  );
}

export function isCarriera(v: unknown): v is Carriera {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isNonEmptyStr(v.nome) &&
    isStr(v.creataIl) &&
    Array.isArray(v.rosa) &&
    v.rosa.every(isGiocatore) &&
    Array.isArray(v.storico) &&
    v.storico.every(isVoceStorico)
  );
}

/** Valida il contenuto di un file di backup già decodificato da JSON. */
export function validaBackup(raw: unknown): Esito<BackupFile> {
  if (!isRec(raw)) return { ok: false, errore: "Il file non contiene un oggetto JSON valido." };
  if (raw.app !== "fc-chaos") return { ok: false, errore: "Il file non è un backup di FC Chaos." };
  if (raw.versione !== 1) return { ok: false, errore: `Versione di backup non supportata: ${String(raw.versione)}.` };

  if (!Array.isArray(raw.carriere) || raw.carriere.length === 0)
    return { ok: false, errore: "Il backup non contiene carriere." };
  const idxCarriera = raw.carriere.findIndex((c) => !isCarriera(c));
  if (idxCarriera >= 0) return { ok: false, errore: `Carriera n. ${idxCarriera + 1} non valida.` };

  if (!Array.isArray(raw.imprevisti)) return { ok: false, errore: "Elenco imprevisti mancante." };
  const idxImp = raw.imprevisti.findIndex((i) => !isImprevisto(i));
  if (idxImp >= 0) return { ok: false, errore: `Imprevisto n. ${idxImp + 1} non valido.` };

  const carriere = raw.carriere as Carriera[];
  const attiva =
    isStr(raw.carrieraAttivaId) && carriere.some((c) => c.id === raw.carrieraAttivaId)
      ? raw.carrieraAttivaId
      : carriere[0].id;

  return {
    ok: true,
    dati: {
      app: "fc-chaos",
      versione: 1,
      esportatoIl: isStr(raw.esportatoIl) ? raw.esportatoIl : "",
      carriere,
      carrieraAttivaId: attiva,
      imprevisti: raw.imprevisti as Imprevisto[],
    },
  };
}

/** Decodifica il testo di un file e lo valida come backup. */
export function parseBackup(testo: string): Esito<BackupFile> {
  let raw: unknown;
  try {
    raw = JSON.parse(testo);
  } catch {
    return { ok: false, errore: "Il file non è un JSON valido." };
  }
  return validaBackup(raw);
}

export function clampInt(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(n)));
}
