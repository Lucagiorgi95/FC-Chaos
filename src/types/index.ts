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
  "Partita & Spogliatoio",
  "Società & Finanze",
] as const;
export type Categoria = (typeof CATEGORIE)[number];

/** Categorie delle versioni precedenti, confluite in quelle attuali. */
export const CATEGORIE_LEGACY: Readonly<Record<string, Categoria>> = {
  "Pre-Partita": "Partita & Spogliatoio",
  "Spogliatoio & Infortuni": "Partita & Spogliatoio",
};

/** Valore del filtro del Generatore: una categoria oppure tutte. */
export type FiltroCategoria = Categoria | "Tutte";

export const GRAVITA = ["Bassa", "Media", "Catastrofica"] as const;
export type Gravita = (typeof GRAVITA)[number];

/** Quando un imprevisto accettato fa scattare il suo seguito. */
export const ATTIVAZIONI = ["accettazione", "completamento"] as const;
export type Attivazione = (typeof ATTIVAZIONI)[number];

/** Collegamento a un imprevisto successivo (catena di eventi). */
export interface Seguito {
  imprevistoId: string;
  attivazione: Attivazione;
  /** Probabilità in percentuale, 1–100. */
  probabilita: number;
}

export interface Imprevisto {
  id: string;
  titolo: string;
  /** Testo con tag dinamici, es. "{GIOCATORE} salta {PARTITE} partite". */
  descrizione: string;
  categoria: Categoria;
  gravita: Gravita;
  /** Evento che può seguire questo (catena). */
  seguito?: Seguito;
  /** Se true l'imprevisto non viene estratto a caso: arriva solo come seguito. */
  soloSeguito?: boolean;
  /** Id del pacchetto a tema da cui proviene (assente per gli imprevisti creati a mano). */
  pacchetto?: string;
}

export type NuovoImprevisto = Omit<Imprevisto, "id">;

// ---------------------------------------------------------------------------
// Tag dinamici
// ---------------------------------------------------------------------------

export const TAG_GIOCATORE = ["GIOCATORE", "TITOLARE", "GIOVANE"] as const;
export const TAG_NUMERICI = ["CIFRA_M", "STIPENDIO", "PARTITE"] as const;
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

/** Giocatore estratto da un tag, conservato per passarlo al seguito della catena. */
export interface GiocatoreEreditato {
  tag: TagGiocatore;
  giocatoreId: string;
}

export interface ImprevistoRisolto {
  imprevisto: Imprevisto;
  segmenti: Segmento[];
  /** Testo finale (segmenti concatenati). */
  testo: string;
  /** Avvisi non bloccanti (es. nessun U21 in rosa → fallback). */
  avvisi: string[];
  /** true se la descrizione contiene almeno un tag giocatore. */
  haTagGiocatore: boolean;
  /** Presente se l'imprevisto è la conseguenza di un vincolo precedente. */
  origine?: { conseguenzaId: string; titolo: string };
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
  /** Giocatori estratti (per far proseguire la catena con le stesse persone). */
  giocatori?: GiocatoreEreditato[];
  /** true quando il tiro per il seguito è già stato fatto. */
  seguitoValutato?: boolean;
  /** Titolo dell'imprevisto da cui questo è scaturito. */
  conseguenzaDi?: string;
}

/** Seguito sbloccato, in attesa di essere rivelato nel Generatore. */
export interface ConseguenzaInArrivo {
  id: string;
  imprevistoId: string;
  /** Titolo del vincolo che l'ha generata. */
  origineTitolo: string;
  giocatori: GiocatoreEreditato[];
  /** ISO 8601 */
  creataIl: string;
}

/** Campionato in cui gioca il club: decide stelle dello staff, tetto stipendi e cifre degli imprevisti. */
export const CAMPIONATI = ["Serie A", "Serie B", "Serie C", "Serie D"] as const;
export type Campionato = (typeof CAMPIONATI)[number];

export interface Carriera {
  id: string;
  nome: string;
  /** Assente nelle carriere create prima delle regole staff (vale Serie A). */
  campionato?: Campionato;
  rosa: Giocatore[];
  storico: VoceStorico[];
  /** Conseguenze sbloccate dalle catene e non ancora rivelate. */
  inArrivo: ConseguenzaInArrivo[];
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
