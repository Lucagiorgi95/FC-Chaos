/**
 * Validazione runtime dei dati provenienti dall'esterno (backup JSON,
 * LocalStorage di versioni precedenti). Nessuna dipendenza esterna.
 */
import { titoloDaGiocatori, titoloGenerico } from "@/lib/chaos-engine";
import { PACCHETTI } from "@/lib/packs";
import {
  ATTIVAZIONI,
  CAMPIONATI,
  CATEGORIE,
  CATEGORIE_LEGACY,
  GRAVITA,
  LEGHE,
  RUOLI,
  TAG_GIOCATORE,
  type BackupFile,
  type Carriera,
  type Categoria,
  type ConseguenzaInArrivo,
  type Giocatore,
  type Gravita,
  type Imprevisto,
  type Ruolo,
  type Seguito,
  type StatoSocieta,
  type TagGiocatore,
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

export function isSeguito(v: unknown): v is Seguito {
  return (
    isRec(v) &&
    isNonEmptyStr(v.imprevistoId) &&
    (ATTIVAZIONI as readonly unknown[]).includes(v.attivazione) &&
    isInt(v.probabilita) &&
    v.probabilita >= 1 &&
    v.probabilita <= 100
  );
}

export function isImprevisto(v: unknown): v is Imprevisto {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isNonEmptyStr(v.titolo) &&
    isNonEmptyStr(v.descrizione) &&
    isCategoria(v.categoria) &&
    isGravita(v.gravita) &&
    (v.seguito === undefined || isSeguito(v.seguito)) &&
    (v.soloSeguito === undefined || typeof v.soloSeguito === "boolean") &&
    (v.pacchetto === undefined || isNonEmptyStr(v.pacchetto))
  );
}

const isGiocatoreEreditato = (v: unknown) =>
  isRec(v) && (TAG_GIOCATORE as readonly unknown[]).includes(v.tag as TagGiocatore) && isNonEmptyStr(v.giocatoreId);

export function isConseguenza(v: unknown): v is ConseguenzaInArrivo {
  return (
    isRec(v) &&
    isNonEmptyStr(v.id) &&
    isNonEmptyStr(v.imprevistoId) &&
    isStr(v.origineTitolo) &&
    Array.isArray(v.giocatori) &&
    v.giocatori.every(isGiocatoreEreditato) &&
    isStr(v.creataIl)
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
    isStr(v.accettatoIl) &&
    (v.giocatori === undefined || (Array.isArray(v.giocatori) && v.giocatori.every(isGiocatoreEreditato)))
  );
}

const isIntMin = (v: unknown, min: number): v is number => isInt(v) && v >= min;

/**
 * Struttura dello stato della società. Non controlla che il presidente esista
 * nella configurazione: un id sconosciuto vale come "nessun presidente".
 */
export function isStatoSocieta(v: unknown): v is StatoSocieta {
  const cc = isRec(v) ? v.category_change : undefined;
  return (
    isRec(v) &&
    isNonEmptyStr(v.active_president_id) &&
    (LEGHE as readonly unknown[]).includes(v.league) &&
    isIntMin(v.seasons_in_charge, 0) &&
    (v.last_position === undefined || isIntMin(v.last_position, 1)) &&
    (v.replaced_previous === undefined || typeof v.replaced_previous === "boolean") &&
    (cc === undefined ||
      (isRec(cc) && (cc.direction === "promotion" || cc.direction === "relegation") && isIntMin(cc.seasons_since, 0)))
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
    v.storico.every(isVoceStorico) &&
    // Assente nei dati creati prima delle catene di eventi.
    (v.inArrivo === undefined || (Array.isArray(v.inArrivo) && v.inArrivo.every(isConseguenza))) &&
    // Assente nei dati creati prima delle regole staff.
    (v.campionato === undefined || (CAMPIONATI as readonly unknown[]).includes(v.campionato)) &&
    // Assente finché non viene sorteggiato il primo presidente.
    (v.societa === undefined || isStatoSocieta(v.societa))
  );
}

/** Sostituisce la categoria se è una di quelle delle versioni precedenti. */
function migraCategoria<T>(v: T): T {
  if (!isRec(v) || !isStr(v.categoria)) return v;
  const nuova = CATEGORIE_LEGACY[v.categoria];
  return nuova ? { ...v, categoria: nuova } : v;
}

/**
 * Converte le categorie legacy (Pre-Partita, Spogliatoio & Infortuni) in
 * quelle attuali, nel catalogo e negli storici. Accetta dati non ancora validati.
 */
export function migraCategorie<T>(dati: T): T {
  if (!isRec(dati)) return dati;
  const out: Rec = { ...dati };
  if (Array.isArray(dati.imprevisti)) out.imprevisti = dati.imprevisti.map(migraCategoria);
  if (Array.isArray(dati.carriere)) {
    out.carriere = dati.carriere.map((c) =>
      isRec(c) && Array.isArray(c.storico) ? { ...c, storico: c.storico.map(migraCategoria) } : c,
    );
  }
  return out as T;
}

/** Testi originali degli imprevisti "Partita" dei pacchetti che duravano più di una partita. */
const DESCRIZIONI_SUPERATE: Readonly<Record<string, string>> = {
  "pk-neopromossa-03": "{GIOCATORE} è diventato il beniamino dei tifosi: non puoi venderlo fino a fine stagione.",
  "pk-neopromossa-11":
    "{TITOLARE} si rompe il crociato in allenamento: è indisponibile fino alla prossima finestra di mercato.",
};

/**
 * v3 → v4: aggiorna gli imprevisti dei pacchetti che duravano più di una partita
 * (solo se l'utente non li ha modificati) e sostituisce i tag rimasti nei titoli
 * di storico e conseguenze in arrivo.
 */
export function migraTitoliEDurate<T extends { imprevisti: Imprevisto[]; carriere: Carriera[] }>(dati: T): T {
  const attuali = new Map(PACCHETTI.flatMap((p) => p.imprevisti.map((i) => [i.id, i] as const)));
  return {
    ...dati,
    imprevisti: dati.imprevisti.map((i) => {
      const nuovo = attuali.get(i.id);
      if (!nuovo || DESCRIZIONI_SUPERATE[i.id] !== i.descrizione) return i;
      return { ...i, titolo: nuovo.titolo, descrizione: nuovo.descrizione, categoria: nuovo.categoria };
    }),
    carriere: dati.carriere.map((c) => ({
      ...c,
      storico: c.storico.map((v) => ({
        ...v,
        titolo: titoloDaGiocatori(v.titolo, v.giocatori ?? [], c.rosa),
        ...(v.conseguenzaDi ? { conseguenzaDi: titoloGenerico(v.conseguenzaDi) } : {}),
      })),
      inArrivo: c.inArrivo.map((x) => ({
        ...x,
        origineTitolo: titoloDaGiocatori(x.origineTitolo, x.giocatori, c.rosa),
      })),
    })),
  };
}

/** Completa i campi aggiunti nelle versioni successive. */
export function normalizzaCarriera(c: Omit<Carriera, "inArrivo"> & { inArrivo?: ConseguenzaInArrivo[] }): Carriera {
  return { ...c, inArrivo: c.inArrivo ?? [] };
}

/**
 * Rimuove i riferimenti rotti: seguiti verso imprevisti inesistenti e
 * conseguenze in arrivo di imprevisti eliminati.
 */
export function pulisciCatene(imprevisti: Imprevisto[], carriere: Carriera[]) {
  const ids = new Set(imprevisti.map((i) => i.id));
  return {
    imprevisti: imprevisti.map((i): Imprevisto => {
      if (!i.seguito || ids.has(i.seguito.imprevistoId)) return i;
      const { seguito: _rotto, ...resto } = i;
      void _rotto;
      return resto;
    }),
    carriere: carriere.map((c) =>
      c.inArrivo.every((x) => ids.has(x.imprevistoId))
        ? c
        : { ...c, inArrivo: c.inArrivo.filter((x) => ids.has(x.imprevistoId)) },
    ),
  };
}

/** Valida il contenuto di un file di backup già decodificato da JSON. */
export function validaBackup(input: unknown): Esito<BackupFile> {
  const raw = migraCategorie(input);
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

  const aggiornati = migraTitoliEDurate({
    imprevisti: raw.imprevisti as Imprevisto[],
    carriere: (raw.carriere as Carriera[]).map(normalizzaCarriera),
  });
  const pulito = pulisciCatene(aggiornati.imprevisti, aggiornati.carriere);
  const carriere = pulito.carriere;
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
      imprevisti: pulito.imprevisti,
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
