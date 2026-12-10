import type { Carriera, Giocatore, Imprevisto } from "@/types";

/**
 * Catalogo iniziale: 12 imprevisti (6 Bassa, 4 Media, 2 Catastrofica),
 * 3 per ciascuna categoria. Gli id sono stabili per permettere il
 * "ripristino default" senza duplicati.
 */
export const IMPREVISTI_DEFAULT: readonly Imprevisto[] = [
  // --- Calciomercato -------------------------------------------------------
  {
    id: "seed-01",
    titolo: "L'agente alza la voce",
    descrizione:
      "L'agente di {GIOCATORE} pretende un rinnovo: entro fine mese devi aumentargli l'ingaggio del 10% oppure inserirlo nella lista dei cedibili.",
    categoria: "Calciomercato",
    gravita: "Bassa",
  },
  {
    id: "seed-02",
    titolo: "Clausola rescissoria",
    descrizione:
      "Un club estero si presenta con {CIFRA_M} per {TITOLARE}. Se nella prossima finestra arriva un'offerta pari o superiore, sei obbligato ad accettarla.",
    categoria: "Calciomercato",
    gravita: "Media",
  },
  {
    id: "seed-03",
    titolo: "Blocco del mercato",
    descrizione:
      "Sanzione federale per irregolarità contabili: niente acquisti per le prossime due finestre di mercato. Puoi solo vendere o tesserare svincolati.",
    categoria: "Calciomercato",
    gravita: "Catastrofica",
  },
  // --- Partita & Spogliatoio ---------------------------------------------
  {
    id: "seed-04",
    titolo: "Intossicazione alimentare",
    descrizione:
      "La cena di squadra è andata storta: {GIOCATORE} non può essere convocato per la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  {
    id: "seed-05",
    titolo: "Il presidente vuole i giovani",
    descrizione:
      "La proprietà chiede spazio al vivaio: {GIOVANE} deve partire titolare nelle prossime {PARTITE} partite.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  {
    id: "seed-06",
    titolo: "Ritardo alla rifinitura",
    descrizione:
      "{TITOLARE} arriva in ritardo all'ultimo allenamento: parte dalla panchina nelle prossime {PARTITE} partite.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
  },
  // --- Società & Finanze ---------------------------------------------------
  {
    id: "seed-07",
    titolo: "Evento dello sponsor",
    descrizione:
      "Lo sponsor tecnico ha organizzato un evento promozionale: {GIOCATORE} deve giocare almeno 60 minuti nella prossima partita in casa.",
    categoria: "Società & Finanze",
    gravita: "Bassa",
  },
  {
    id: "seed-08",
    titolo: "Taglio al budget",
    descrizione:
      "Il CdA riduce il budget trasferimenti di {CIFRA_M}. Aggiorna il budget in carriera o considera quella cifra come non spendibile fino a fine stagione.",
    categoria: "Società & Finanze",
    gravita: "Media",
  },
  {
    id: "seed-09",
    titolo: "Crisi societaria",
    descrizione:
      "La proprietà è sull'orlo del fallimento: {TITOLARE} va ceduto al miglior offerente nella prossima finestra e il monte ingaggi resta congelato per tutta la stagione.",
    categoria: "Società & Finanze",
    gravita: "Catastrofica",
  },
  // --- Partita & Spogliatoio (spogliatoio & infortuni) -------------------
  {
    id: "seed-10",
    titolo: "Affaticamento muscolare",
    descrizione:
      "Lo staff medico è preoccupato per {GIOCATORE}: deve uscire entro il 60' nelle prossime {PARTITE} partite.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  {
    id: "seed-11",
    titolo: "Lite nello spogliatoio",
    descrizione:
      "{GIOCATORE} e {GIOCATORE} sono venuti alle mani dopo l'allenamento: non possono partire titolari insieme nella prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  {
    id: "seed-12",
    titolo: "Stiramento in allenamento",
    descrizione:
      "{TITOLARE} si ferma durante la partitella: è fuori per {PARTITE} partite. Segnalo come indisponibile in rosa.",
    categoria: "Partita & Spogliatoio",
    gravita: "Media",
  },
];

/** Rosa dimostrativa con nomi di fantasia: permette di provare subito il generatore. */
export const ROSA_DEMO: readonly Giocatore[] = [
  { id: "demo-01", nome: "Marco Venturi", ruolo: "POR", overall: 82, eta: 29, disponibile: true },
  { id: "demo-02", nome: "Tommaso Greco", ruolo: "POR", overall: 70, eta: 20, disponibile: true },
  { id: "demo-03", nome: "Luca Ferraris", ruolo: "DIF", overall: 81, eta: 27, disponibile: true },
  { id: "demo-04", nome: "Davide Moretti", ruolo: "DIF", overall: 79, eta: 31, disponibile: true },
  { id: "demo-05", nome: "Andrea Colombo", ruolo: "DIF", overall: 77, eta: 24, disponibile: true },
  { id: "demo-06", nome: "Simone Rinaldi", ruolo: "DIF", overall: 75, eta: 33, disponibile: true },
  { id: "demo-07", nome: "Nicolò Bassi", ruolo: "DIF", overall: 68, eta: 19, disponibile: true },
  { id: "demo-08", nome: "Federico Galli", ruolo: "CEN", overall: 84, eta: 28, disponibile: true },
  { id: "demo-09", nome: "Matteo Lombardi", ruolo: "CEN", overall: 80, eta: 25, disponibile: true },
  { id: "demo-10", nome: "Giorgio Fontana", ruolo: "CEN", overall: 78, eta: 30, disponibile: true },
  { id: "demo-11", nome: "Riccardo Serra", ruolo: "CEN", overall: 74, eta: 22, disponibile: true },
  { id: "demo-12", nome: "Pietro Caruso", ruolo: "CEN", overall: 71, eta: 18, disponibile: true },
  { id: "demo-13", nome: "Alessio Mancini", ruolo: "ATT", overall: 85, eta: 26, disponibile: true },
  { id: "demo-14", nome: "Stefano Barbieri", ruolo: "ATT", overall: 80, eta: 32, disponibile: true },
  { id: "demo-15", nome: "Emanuele Testa", ruolo: "ATT", overall: 76, eta: 23, disponibile: true },
  { id: "demo-16", nome: "Kevin Okafor", ruolo: "ATT", overall: 69, eta: 21, disponibile: true },
];

export const CARRIERA_DEFAULT_ID = "carriera-default";

/** Data fissa per il seed: niente `new Date()` a livello di modulo. */
const DATA_SEED = "2026-01-01T00:00:00.000Z";

export function carrieraDefault(): Carriera {
  return {
    id: CARRIERA_DEFAULT_ID,
    nome: "La mia carriera",
    rosa: ROSA_DEMO.map((g) => ({ ...g })),
    storico: [],
    inArrivo: [],
    creataIl: DATA_SEED,
  };
}

export function imprevistiDefault(): Imprevisto[] {
  return IMPREVISTI_DEFAULT.map((i) => ({ ...i }));
}
