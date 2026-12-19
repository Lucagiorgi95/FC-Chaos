/**
 * Pacchetti di imprevisti a tema, integrati nell'app.
 * Gli id sono stabili ("pk-<pacchetto>-NN"): reinstallare un pacchetto
 * aggiunge solo gli imprevisti mancanti e non duplica né sovrascrive quelli
 * modificati dall'utente.
 */
import type { Imprevisto } from "@/types";

export interface PacchettoTema {
  id: string;
  nome: string;
  descrizione: string;
  /** Colore d'accento della card (classi Tailwind). */
  accento: string;
  imprevisti: readonly Imprevisto[];
}

type Def = Omit<Imprevisto, "id" | "pacchetto" | "seguito"> & {
  /** Numero (NN) dell'imprevisto seguito nello stesso pacchetto. */
  seguito?: { n: number; attivazione: "accettazione" | "completamento"; probabilita: number };
};

function crea(pacchetto: string, defs: Record<number, Def>): Imprevisto[] {
  const id = (n: number) => `pk-${pacchetto}-${String(n).padStart(2, "0")}`;
  return Object.entries(defs).map(([n, { seguito, ...d }]) => ({
    id: id(Number(n)),
    ...d,
    pacchetto,
    ...(seguito
      ? { seguito: { imprevistoId: id(seguito.n), attivazione: seguito.attivazione, probabilita: seguito.probabilita } }
      : {}),
  }));
}

const NEOPROMOSSA = crea("neopromossa", {
  1: {
    titolo: "Il vivaio prima di tutto",
    descrizione: "Il presidente vuole valorizzare i ragazzi: {GIOVANE} deve partire titolare nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  2: {
    titolo: "Trasferta infinita",
    descrizione: "Nove ore di pullman per la prossima trasferta: schiera almeno 3 titolari diversi rispetto alla partita precedente.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  3: {
    titolo: "L'idolo della curva",
    descrizione: "{GIOCATORE} è diventato il beniamino dei tifosi: non puoi venderlo fino a fine stagione.",
    categoria: "Calciomercato",
    gravita: "Bassa",
  },
  4: {
    titolo: "Nessuno vuole venire",
    descrizione: "Gli agenti snobbano una neopromossa: nella prossima finestra di mercato puoi fare al massimo 2 acquisti.",
    categoria: "Calciomercato",
    gravita: "Bassa",
  },
  5: {
    titolo: "Stadio da mettere a norma",
    descrizione: "La Lega impone lavori allo stadio: considera {CIFRA_M} del budget trasferimenti come già spesi fino a fine stagione.",
    categoria: "Società & Finanze",
    gravita: "Media",
  },
  6: {
    titolo: "Offerta irrinunciabile",
    descrizione: "Una big mette sul piatto {CIFRA_M} per {TITOLARE}: il presidente vuole incassare. Se arriva un'offerta nella prossima finestra, accettala.",
    categoria: "Calciomercato",
    gravita: "Media",
    seguito: { n: 7, attivazione: "accettazione", probabilita: 50 },
  },
  7: {
    titolo: "I soldi della cessione spariscono",
    descrizione: "L'incasso per {GIOCATORE} serve a ripianare i debiti: nella prossima finestra puoi reinvestire al massimo metà della cifra.",
    categoria: "Società & Finanze",
    gravita: "Media",
    soloSeguito: true,
  },
  8: {
    titolo: "Spogliatoio diviso",
    descrizione: "{GIOCATORE} e {GIOCATORE} non si parlano più: nella prossima partita non possono essere titolari insieme.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
    seguito: { n: 9, attivazione: "completamento", probabilita: 40 },
  },
  9: {
    titolo: "Il leader pretende spazio",
    descrizione: "Dopo le tensioni {GIOCATORE} vuole sentirsi centrale: deve partire titolare nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
    soloSeguito: true,
  },
  10: {
    titolo: "Mercato congelato",
    descrizione: "Il CdA teme la retrocessione e blocca le spese: nella prossima finestra solo svincolati e prestiti.",
    categoria: "Società & Finanze",
    gravita: "Catastrofica",
  },
  11: {
    titolo: "Emergenza infermeria",
    descrizione: "{TITOLARE}, {TITOLARE} e {TITOLARE} si fermano in allenamento: nessuno dei tre può essere convocato per la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Catastrofica",
  },
});

const BIG_EUROPEA = crea("big-europea", {
  1: {
    titolo: "Turnover obbligato",
    descrizione: "Tre competizioni in un mese: {TITOLARE} riposa nella prossima partita di campionato.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  2: {
    titolo: "Conferenza stampa infuocata",
    descrizione: "Le tue parole sull'arbitro ti costano la squalifica: nella prossima partita niente cambi tattici durante il match.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  3: {
    titolo: "Chat finita sui giornali",
    descrizione: "Una conversazione privata dello spogliatoio diventa pubblica: {GIOCATORE} è escluso dai convocati per la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  4: {
    titolo: "Il volto dello sponsor",
    descrizione: "Lo sponsor globale vuole {GIOCATORE} sempre in campo: deve giocare almeno 45 minuti nella prossima partita.",
    categoria: "Società & Finanze",
    gravita: "Bassa",
  },
  5: {
    titolo: "Il talento che incanta",
    descrizione: "All'allenamento a porte aperte {GIOVANE} fa impazzire 20.000 tifosi: deve entrare in campo nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  6: {
    titolo: "Acquisto da copertina",
    descrizione: "Il presidente vuole un colpo per i tifosi: nella prossima finestra devi spendere almeno {CIFRA_M} per un solo giocatore.",
    categoria: "Calciomercato",
    gravita: "Media",
  },
  7: {
    titolo: "La stella vuole l'adeguamento",
    descrizione: "L'agente di {TITOLARE} chiede di più: aumentagli l'ingaggio del 20% entro fine mese.",
    categoria: "Calciomercato",
    gravita: "Media",
    seguito: { n: 8, attivazione: "completamento", probabilita: 50 },
  },
  8: {
    titolo: "Il rinnovo fa scuola",
    descrizione: "Dopo l'aumento a {GIOCATORE}, anche {TITOLARE} vuole il 15% in più: accontentalo o resta in panchina nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
    soloSeguito: true,
  },
  9: {
    titolo: "Il campione vuole partire",
    descrizione: "{TITOLARE} annuncia di voler cambiare aria: va ceduto nella prossima finestra al miglior offerente.",
    categoria: "Calciomercato",
    gravita: "Catastrofica",
    seguito: { n: 10, attivazione: "accettazione", probabilita: 60 },
  },
  10: {
    titolo: "La curva non perdona",
    descrizione: "I tifosi contestano l'addio di {GIOCATORE}: nella prossima partita schiera almeno due Under 21 tra i titolari.",
    categoria: "Società & Finanze",
    gravita: "Media",
    soloSeguito: true,
  },
  11: {
    titolo: "Sanzione UEFA",
    descrizione: "Fair play finanziario violato: devi vendere giocatori per almeno {CIFRA_M} nella prossima finestra e non puoi acquistare.",
    categoria: "Società & Finanze",
    gravita: "Catastrofica",
  },
});

const CLUB_IN_CRISI = crea("club-in-crisi", {
  1: {
    titolo: "Centro sportivo chiuso",
    descrizione: "Utenze staccate per debiti, ci si allena al parco: nella prossima partita {GIOCATORE} gioca fuori ruolo.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  2: {
    titolo: "Riconquistare il pubblico",
    descrizione: "Striscioni contro la proprietà: nella prossima partita in casa {GIOVANE} parte titolare.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  3: {
    titolo: "Staff medico ridotto",
    descrizione: "Senza fisioterapisti il fastidio di {GIOCATORE} peggiora: salta la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  4: {
    titolo: "Solo parametri zero",
    descrizione: "Niente soldi per i cartellini: nella prossima finestra puoi tesserare solo giocatori svincolati.",
    categoria: "Calciomercato",
    gravita: "Bassa",
  },
  5: {
    titolo: "Stipendi in ritardo",
    descrizione: "La società non paga da due mesi: nella prossima finestra devi vendere un giocatore per almeno {CIFRA_M}.",
    categoria: "Società & Finanze",
    gravita: "Media",
    seguito: { n: 6, attivazione: "completamento", probabilita: 50 },
  },
  6: {
    titolo: "Sciopero dei senatori",
    descrizione: "Senza stipendio {GIOCATORE} si rifiuta di giocare: fuori dai convocati per la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
    soloSeguito: true,
  },
  7: {
    titolo: "Svendita",
    descrizione: "Servono liquidi subito: accetta la prima offerta che arriva per {GIOCATORE}, qualunque sia la cifra.",
    categoria: "Calciomercato",
    gravita: "Media",
  },
  8: {
    titolo: "Il fondo vuole risultati",
    descrizione: "La nuova proprietà è impaziente: se perdi la prossima partita, metti {TITOLARE} sulla lista dei cedibili.",
    categoria: "Società & Finanze",
    gravita: "Media",
  },
  9: {
    titolo: "Il capitano contro la società",
    descrizione: "{TITOLARE} attacca la proprietà in un'intervista: gli viene tolta la fascia da capitano nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
    seguito: { n: 10, attivazione: "accettazione", probabilita: 35 },
  },
  10: {
    titolo: "Il capitano chiede la cessione",
    descrizione: "{GIOCATORE} non vuole più restare: deve essere venduto nella prossima finestra, anche sotto prezzo.",
    categoria: "Calciomercato",
    gravita: "Catastrofica",
    soloSeguito: true,
  },
  11: {
    titolo: "Conti pignorati",
    descrizione: "L'ufficiale giudiziario blocca i conti: nessun acquisto e nessun rinnovo per le prossime due finestre di mercato.",
    categoria: "Società & Finanze",
    gravita: "Catastrofica",
  },
});

export const PACCHETTI: readonly PacchettoTema[] = [
  {
    id: "neopromossa",
    nome: "Neopromossa",
    descrizione: "Pochi soldi, tanto cuore e l'incubo retrocessione. Vivaio, bandiere e una società che conta ogni euro.",
    accento: "from-sky-500/20 to-sky-500/0 ring-sky-500/30",
    imprevisti: NEOPROMOSSA,
  },
  {
    id: "big-europea",
    nome: "Big europea",
    descrizione: "Stelle, sponsor e pressione mediatica. Ogni rinnovo è una trattativa e ogni partenza scatena la piazza.",
    accento: "from-amber-500/20 to-amber-500/0 ring-amber-500/30",
    imprevisti: BIG_EUROPEA,
  },
  {
    id: "club-in-crisi",
    nome: "Club in crisi",
    descrizione: "Stipendi in ritardo, conti bloccati e uno spogliatoio sull'orlo della rivolta. Sopravvivere è già un trofeo.",
    accento: "from-red-500/20 to-red-500/0 ring-red-500/30",
    imprevisti: CLUB_IN_CRISI,
  },
];

export const trovaPacchetto = (id: string) => PACCHETTI.find((p) => p.id === id);

/** Stato di installazione di un pacchetto rispetto al catalogo. */
export function statoPacchetto(p: PacchettoTema, catalogo: readonly Imprevisto[]) {
  const presenti = new Set(catalogo.map((i) => i.id));
  const installati = p.imprevisti.filter((i) => presenti.has(i.id)).length;
  return {
    installati,
    totale: p.imprevisti.length,
    stato: installati === 0 ? "assente" : installati === p.imprevisti.length ? "installato" : "parziale",
  } as const;
}
