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
  /** Può contenere tag dinamici, es. "Assalto finale per {TITOLARE}". */
  titolo: string;
  /** Testo con tag dinamici, es. "{GIOCATORE} salta la prossima partita". */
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
  /** Titolo finale, con i tag sostituiti dagli stessi valori della descrizione. */
  titolo: string;
  segmentiTitolo: Segmento[];
  segmenti: Segmento[];
  /** Testo finale (segmenti concatenati). */
  testo: string;
  /** Avvisi non bloccanti (es. nessun U21 in rosa → fallback). */
  avvisi: string[];
  /** true se titolo o descrizione contengono almeno un tag giocatore. */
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

// ---------------------------------------------------------------------------
// Società: presidenti (dati di configurazione in src/config/presidenti.json)
// Le chiavi seguono lo schema del file di configurazione, in inglese.
// ---------------------------------------------------------------------------

/** Lettera del campionato usata nella configurazione dei presidenti ("A" = Serie A). */
export const LEGHE = ["A", "B", "C", "D"] as const;
export type Lega = (typeof LEGHE)[number];

/** Carattere del presidente. */
export const TONI = ["negative", "neutral", "positive"] as const;
export type Tono = (typeof TONI)[number];

/** Mercato in entrata. */
export type RegolaTrasferimenti =
  | { mode: "loans_only" }
  /** Acquisti liberi; con `max_permanent_per_window` al massimo N a titolo definitivo per finestra. */
  | { mode: "free"; max_permanent_per_window?: number };

/** Stipendi di acquisti e rinnovi. */
export type RegolaStipendi =
  /** Nessun acquisto o rinnovo sopra `value` (€ a settimana), sempre sotto il tetto di lega. */
  | { mode: "fixed"; scope: "whole_roster"; value: number }
  /** Liberi fino al tetto del campionato. */
  | { mode: "league_cap" };

/** Quando si possono rinnovare i contratti. */
export type RegolaRinnovi =
  | { mode: "standard" }
  /** Solo nell'ultimo anno di contratto. */
  | { mode: "last_year_only" }
  /** Ultimo anno di contratto, più `max_per_season` rinnovi anticipati a stagione. */
  | { mode: "early"; max_per_season: number };

/** Vincoli di gioco: li leggono le regole di mercato e stipendi, nient'altro. */
export interface RegolePresidente {
  transfers: RegolaTrasferimenti;
  salary: RegolaStipendi;
  renewals: RegolaRinnovi;
}

/** Condizioni per cambiare presidente: le legge solo il sistema di cambio. Tutte quelle presenti devono valere. */
export interface RegoleCambio {
  /** Stagioni di mandato concluse prima di poterlo cambiare. */
  min_seasons: number;
  /** La promozione apre subito il sorteggio nella nuova lega; altrimenti serve una stagione nella nuova lega. */
  allow_on_promotion: boolean;
  /** Come sopra, per la retrocessione. */
  allow_on_relegation: boolean;
  /** Se è arrivato sostituendo un altro presidente: stagioni di attesa prima di un nuovo cambio. */
  cooldown_seasons?: number;
  /** Obiettivo di classifica: l'ultima stagione chiusa con lui va finita entro questa posizione. */
  max_position?: number;
  /** Si cambia solo dopo una promozione o una retrocessione (niente re-roll nella stessa lega). */
  require_category_change?: boolean;
}

export interface Presidente {
  id: string;
  league: Lega;
  tone: Tono;
  name: string;
  bio: string;
  age: number;
  nationality: string;
  /** Frase di carattere. */
  motto: string;
  /** Ritratto: percorso di un'immagine in public/ (es. "/presidenti/A-neg-01.svg"). Senza, la carta mostra le iniziali. */
  portrait?: string;
  /** true finché nome e testi sono di esempio, da sostituire. */
  placeholder?: boolean;
  rules: RegolePresidente;
  change_rules: RegoleCambio;
}

export type DirezioneCambio = "promotion" | "relegation";

/** Stato della società salvato nella carriera. */
export interface StatoSocieta {
  active_president_id: string;
  /** Campionato in cui il presidente attivo è stato sorteggiato. */
  league: Lega;
  /** Stagioni concluse con questo presidente. */
  seasons_in_charge: number;
  /** Posizione finale dell'ultima stagione chiusa con questo presidente. */
  last_position?: number;
  /** true se è arrivato sostituendo un altro presidente (vale il periodo di attesa). */
  replaced_previous?: boolean;
  /** Presente quando la squadra ha cambiato categoria rispetto a `league`. */
  category_change?: { direction: DirezioneCambio; seasons_since: number };
}

export interface Carriera {
  id: string;
  nome: string;
  /** Assente nelle carriere create prima delle regole staff (vale Serie A). */
  campionato?: Campionato;
  /** Assente finché non viene sorteggiato il primo presidente. */
  societa?: StatoSocieta;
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
