/**
 * FC Chaos — modello dati del dominio.
 * Tutte le entità sono serializzabili in JSON (persistenza LocalStorage + backup).
 */

// ---------------------------------------------------------------------------
// Rosa
// ---------------------------------------------------------------------------

export const RUOLI = ["POR", "DIF", "CEN", "ATT"] as const;
export type Ruolo = (typeof RUOLI)[number];

export interface Giocatore {
  id: string;
  nome: string;
  ruolo: Ruolo;
  /** 1–99 */
  overall: number;
  eta: number;
  disponibile: boolean;
}

/** Dati necessari per creare un giocatore (l'id è generato dallo store). */
export type NuovoGiocatore = Omit<Giocatore, "id" | "disponibile"> & {
  disponibile?: boolean;
};

// ---------------------------------------------------------------------------
// Imprevisti
// ---------------------------------------------------------------------------

export const CATEGORIE = [
  "Calciomercato",
  "Pre-Partita",
  "Società & Finanze",
  "Spogliatoio & Infortuni",
] as const;
export type Categoria = (typeof CATEGORIE)[number];

/** Valore del filtro del Generatore: una categoria oppure tutte. */
export type FiltroCategoria = Categoria | "Tutte";

export const GRAVITA = ["Bassa", "Media", "Catastrofica"] as const;
export type Gravita = (typeof GRAVITA)[number];

export interface Imprevisto {
  id: string;
  titolo: string;
  /** Testo con tag dinamici, es. "{GIOCATORE} salta {PARTITE} partite". */
  descrizione: string;
  categoria: Categoria;
  gravita: Gravita;
}

export type NuovoImprevisto = Omit<Imprevisto, "id">;

// ---------------------------------------------------------------------------
// Tag dinamici
// ---------------------------------------------------------------------------

export const TAG_GIOCATORE = ["GIOCATORE", "TITOLARE", "GIOVANE"] as const;
export const TAG_NUMERICI = ["CIFRA_M", "PARTITE"] as const;
export const TAGS = [...TAG_GIOCATORE, ...TAG_NUMERICI] as const;

export type TagGiocatore = (typeof TAG_GIOCATORE)[number];
export type TagNumerico = (typeof TAG_NUMERICI)[number];
export type Tag = (typeof TAGS)[number];

/** Un pezzo di testo risolto: testo semplice oppure valore prodotto da un tag. */
export type Segmento =
  | { tipo: "testo"; valore: string }
  | {
      tipo: "tag";
      tag: Tag;
      valore: string;
      /** Presente solo per i tag giocatore risolti con successo. */
      giocatoreId?: string;
    };

export interface ImprevistoRisolto {
  imprevisto: Imprevisto;
  segmenti: Segmento[];
  /** Testo finale (segmenti concatenati). */
  testo: string;
  /** Avvisi non bloccanti (es. nessun U21 in rosa → fallback). */
  avvisi: string[];
  /** true se la descrizione contiene almeno un tag giocatore. */
  haTagGiocatore: boolean;
}

// ---------------------------------------------------------------------------
// Storico & Carriere
// ---------------------------------------------------------------------------

export type StatoVincolo = "In Corso" | "Completato";

export interface VoceStorico {
  id: string;
  imprevistoId: string;
  titolo: string;
  /** Testo con i tag già risolti al momento dell'accettazione. */
  testo: string;
  categoria: Categoria;
  gravita: Gravita;
  stato: StatoVincolo;
  /** ISO 8601 */
  accettatoIl: string;
}

export interface Carriera {
  id: string;
  nome: string;
  rosa: Giocatore[];
  storico: VoceStorico[];
  /** ISO 8601 */
  creataIl: string;
}

// ---------------------------------------------------------------------------
// Backup
// ---------------------------------------------------------------------------

export interface BackupFile {
  app: "fc-chaos";
  versione: 1;
  esportatoIl: string;
  carriere: Carriera[];
  carrieraAttivaId: string;
  imprevisti: Imprevisto[];
}

// ---------------------------------------------------------------------------
// Random source (iniettabile per test deterministici)
// ---------------------------------------------------------------------------

/** Funzione che restituisce un numero in [0, 1), come Math.random. */
export type Rng = () => number;
