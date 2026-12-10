/**
 * Import/export degli imprevisti in formato CSV.
 *
 * Intestazione obbligatoria (ordine libero, maiuscole/accenti indifferenti):
 *   titolo, descrizione, categoria, gravita
 * Colonne facoltative per le catene di eventi:
 *   seguito (titolo dell'imprevisto successivo), attivazione, probabilita, solo_seguito
 */
import { parseCsv, toCsv } from "@/lib/csv";
import { nuovoId } from "@/lib/ids";
import {
  TAGS,
  type Attivazione,
  type Categoria,
  type Gravita,
  type Imprevisto,
  type NuovoImprevisto,
} from "@/types";

export const COLONNE_CSV = ["titolo", "descrizione", "categoria", "gravita"] as const;
type Colonna = (typeof COLONNE_CSV)[number];

/** Colonne facoltative (catene). La chiave è il nome normalizzato dell'intestazione. */
export const COLONNE_CATENA = ["seguito", "attivazione", "probabilita", "solo_seguito"] as const;
type ColonnaCatena = (typeof COLONNE_CATENA)[number];

export const MAX_TITOLO = 60;
export const MAX_DESCRIZIONE = 400;

/** Normalizza per confronti tolleranti: minuscolo, senza accenti/punteggiatura. */
function chiave(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " e ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const ALIAS_CATEGORIA: Record<string, Categoria> = {
  calciomercato: "Calciomercato",
  mercato: "Calciomercato",
  "partita e spogliatoio": "Partita & Spogliatoio",
  "spogliatoio e partita": "Partita & Spogliatoio",
  "pre partita": "Partita & Spogliatoio",
  prepartita: "Partita & Spogliatoio",
  partita: "Partita & Spogliatoio",
  "societa e finanze": "Società & Finanze",
  societa: "Società & Finanze",
  finanze: "Società & Finanze",
  "spogliatoio e infortuni": "Partita & Spogliatoio",
  spogliatoio: "Partita & Spogliatoio",
  infortuni: "Partita & Spogliatoio",
};

const ALIAS_GRAVITA: Record<string, Gravita> = {
  bassa: "Bassa",
  comune: "Bassa",
  media: "Media",
  rara: "Media",
  catastrofica: "Catastrofica",
  epica: "Catastrofica",
  alta: "Catastrofica",
};

export const parseCategoria = (s: string): Categoria | null => ALIAS_CATEGORIA[chiave(s)] ?? null;
export const parseGravita = (s: string): Gravita | null => ALIAS_GRAVITA[chiave(s)] ?? null;


const ALIAS_ATTIVAZIONE: Record<string, Attivazione> = {
  accettazione: "accettazione",
  accettato: "accettazione",
  accettata: "accettazione",
  completamento: "completamento",
  completato: "completamento",
  completata: "completamento",
};
export const parseAttivazione = (s: string): Attivazione | null => ALIAS_ATTIVAZIONE[chiave(s)] ?? null;

const VERO = new Set(["si", "s", "yes", "y", "true", "1", "x", "vero"]);
const FALSO = new Set(["", "no", "n", "false", "0", "falso"]);

/** Chiave per riconoscere i duplicati (stesso titolo e stessa descrizione). */
export const chiaveImprevisto = (i: Pick<Imprevisto, "titolo" | "descrizione">) =>
  `${chiave(i.titolo)}|${chiave(i.descrizione)}`;

export interface ErroreCsv {
  riga: number;
  messaggio: string;
}

/** Riga valida del CSV. Il seguito è indicato per titolo e collegato all'import. */
export interface RigaImprevistoCsv extends Omit<NuovoImprevisto, "seguito"> {
  rifSeguito?: { titolo: string; attivazione: Attivazione; probabilita: number };
}

export interface EsitoCsvImprevisti {
  imprevisti: RigaImprevistoCsv[];
  errori: ErroreCsv[];
  /** Righe valide ma già presenti nel catalogo (o ripetute nel file). */
  duplicati: { riga: number; titolo: string }[];
  /** Tag scritti tra graffe ma non riconosciuti, per riga. */
  avvisi: ErroreCsv[];
}

const TAG_SCONOSCIUTO = /\{([^{}]+)\}/g;

export function parseCsvImprevisti(testo: string, esistenti: readonly Imprevisto[] = []): EsitoCsvImprevisti {
  const esito: EsitoCsvImprevisti = { imprevisti: [], errori: [], duplicati: [], avvisi: [] };
  const righe = parseCsv(testo);
  if (righe.length === 0) {
    esito.errori.push({ riga: 1, messaggio: "Il file è vuoto." });
    return esito;
  }

  // Intestazione
  const [intestazione, ...dati] = righe;
  const indice = new Map<Colonna | ColonnaCatena, number>();
  intestazione.campi.forEach((c, i) => {
    const k = chiave(c).replace(/ /g, "_") as Colonna | ColonnaCatena;
    const nota = (COLONNE_CSV as readonly string[]).includes(k) || (COLONNE_CATENA as readonly string[]).includes(k);
    if (nota && !indice.has(k)) indice.set(k, i);
  });
  const mancanti = COLONNE_CSV.filter((c) => !indice.has(c));
  if (mancanti.length) {
    esito.errori.push({
      riga: intestazione.riga,
      messaggio: `Intestazione non valida: mancano le colonne ${mancanti.join(", ")}. Attese: ${COLONNE_CSV.join(", ")}.`,
    });
    return esito;
  }
  if (dati.length === 0) {
    esito.errori.push({ riga: intestazione.riga, messaggio: "Nessun imprevisto dopo l'intestazione." });
    return esito;
  }

  const visti = new Set(esistenti.map(chiaveImprevisto));
  const get = (campi: string[], col: Colonna | ColonnaCatena) =>
    indice.has(col) ? (campi[indice.get(col)!] ?? "").trim() : "";

  // Titoli a cui un seguito può puntare: catalogo + righe del file.
  const titoliNoti = new Set(esistenti.map((i) => chiave(i.titolo)));
  for (const { campi } of dati) {
    const t = get(campi, "titolo");
    if (t) titoliNoti.add(chiave(t));
  }

  for (const { riga, campi } of dati) {
    const titolo = get(campi, "titolo");
    const descrizione = get(campi, "descrizione").replace(/\s*\r?\n\s*/g, " ");
    const catRaw = get(campi, "categoria");
    const gravRaw = get(campi, "gravita");

    const problemi: string[] = [];
    if (!titolo) problemi.push("titolo mancante");
    else if (titolo.length > MAX_TITOLO) problemi.push(`titolo oltre ${MAX_TITOLO} caratteri`);
    if (!descrizione) problemi.push("descrizione mancante");
    else if (descrizione.length > MAX_DESCRIZIONE) problemi.push(`descrizione oltre ${MAX_DESCRIZIONE} caratteri`);
    const categoria = parseCategoria(catRaw);
    if (!categoria) problemi.push(`categoria «${catRaw}» non valida`);
    const gravita = parseGravita(gravRaw);
    if (!gravita) problemi.push(`gravità «${gravRaw}» non valida`);

    // Catena (facoltativa)
    const seguitoTitolo = get(campi, "seguito");
    const attRaw = get(campi, "attivazione");
    const probRaw = get(campi, "probabilita").replace(/%$/, "").trim();
    const soloRaw = chiave(get(campi, "solo_seguito"));
    let rifSeguito: RigaImprevistoCsv["rifSeguito"];
    if (seguitoTitolo) {
      const attivazione = attRaw ? parseAttivazione(attRaw) : "completamento";
      const probabilita = probRaw ? Number(probRaw) : 100;
      if (!attivazione) problemi.push(`attivazione «${attRaw}» non valida (accettazione o completamento)`);
      if (!Number.isInteger(probabilita) || probabilita < 1 || probabilita > 100)
        problemi.push(`probabilità «${probRaw}» non valida (intero 1–100)`);
      if (attivazione && !problemi.length) {
        if (!titoliNoti.has(chiave(seguitoTitolo))) {
          esito.avvisi.push({ riga, messaggio: `seguito «${seguitoTitolo}» non trovato: la catena verrà ignorata` });
        } else if (chiave(seguitoTitolo) === chiave(titolo)) {
          esito.avvisi.push({ riga, messaggio: "un imprevisto non può essere il seguito di se stesso: catena ignorata" });
        } else {
          rifSeguito = { titolo: seguitoTitolo, attivazione, probabilita };
        }
      }
    }
    if (!VERO.has(soloRaw) && !FALSO.has(soloRaw)) problemi.push(`solo_seguito «${get(campi, "solo_seguito")}» non valido (sì/no)`);
    const soloSeguito = VERO.has(soloRaw);

    if (problemi.length || !categoria || !gravita) {
      esito.errori.push({ riga, messaggio: problemi.join("; ") });
      continue;
    }

    const sconosciuti = [...descrizione.matchAll(TAG_SCONOSCIUTO)]
      .map((m) => m[1])
      .filter((t) => !(TAGS as readonly string[]).includes(t));
    if (sconosciuti.length) {
      esito.avvisi.push({
        riga,
        messaggio: `tag non riconosciuti (resteranno come testo): ${sconosciuti.map((t) => `{${t}}`).join(", ")}`,
      });
    }

    const nuovo: RigaImprevistoCsv = {
      titolo,
      descrizione,
      categoria,
      gravita,
      ...(rifSeguito ? { rifSeguito } : {}),
      ...(soloSeguito ? { soloSeguito } : {}),
    };
    const k = chiaveImprevisto(nuovo);
    if (visti.has(k)) {
      esito.duplicati.push({ riga, titolo });
      continue;
    }
    visti.add(k);
    esito.imprevisti.push(nuovo);
  }
  return esito;
}

/**
 * Trasforma le righe importate in imprevisti con id, collegando i seguiti per
 * titolo: prima tra le righe del file, poi nel catalogo esistente.
 */
export function collegaSeguiti(
  righe: readonly RigaImprevistoCsv[],
  esistenti: readonly Imprevisto[],
  genId: () => string = () => nuovoId("imp"),
): Imprevisto[] {
  const conId = righe.map((r) => ({ riga: r, id: genId() }));
  const perTitolo = new Map<string, string>();
  for (const i of esistenti) perTitolo.set(chiave(i.titolo), i.id);
  for (const { riga, id } of conId) perTitolo.set(chiave(riga.titolo), id);

  return conId.map(({ riga, id }) => {
    const { rifSeguito, ...resto } = riga;
    const target = rifSeguito ? perTitolo.get(chiave(rifSeguito.titolo)) : undefined;
    return {
      id,
      ...resto,
      ...(rifSeguito && target && target !== id
        ? { seguito: { imprevistoId: target, attivazione: rifSeguito.attivazione, probabilita: rifSeguito.probabilita } }
        : {}),
    };
  });
}

/**
 * Serializza in CSV. Le colonne delle catene compaiono solo se servono;
 * il seguito è scritto come titolo (cercato in `catalogo` e nella lista stessa).
 */
export function imprevistiToCsv(
  imprevisti: readonly NuovoImprevisto[] | readonly Imprevisto[],
  catalogo: readonly Imprevisto[] = [],
): string {
  const titoli = new Map<string, string>();
  for (const i of [...catalogo, ...(imprevisti as readonly Partial<Imprevisto>[])]) {
    if (i.id && i.titolo) titoli.set(i.id, i.titolo);
  }
  const conCatene = imprevisti.some((i) => i.seguito || i.soloSeguito);
  const intestazione: string[] = conCatene ? [...COLONNE_CSV, ...COLONNE_CATENA] : [...COLONNE_CSV];
  return toCsv([
    intestazione,
    ...imprevisti.map((i) => {
      const base = [i.titolo, i.descrizione, i.categoria, i.gravita];
      if (!conCatene) return base;
      const s = i.seguito && titoli.get(i.seguito.imprevistoId);
      return [
        ...base,
        s ?? "",
        s && i.seguito ? i.seguito.attivazione : "",
        s && i.seguito ? String(i.seguito.probabilita) : "",
        i.soloSeguito ? "sì" : "",
      ];
    }),
  ]);
}

/** Esempi del modello scaricabile (uno per categoria, tutte le gravità). */
export const ESEMPI_MODELLO: readonly NuovoImprevisto[] = [
  {
    titolo: "Offerta indecente",
    descrizione: "Un club rivale offre {CIFRA_M} per {TITOLARE}: se l'offerta arriva davvero, sei obbligato ad accettarla.",
    categoria: "Calciomercato",
    gravita: "Media",
  },
  {
    titolo: "Febbre prima del match",
    descrizione: "{GIOCATORE} si sveglia con la febbre: non può essere convocato per la prossima partita.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
  {
    titolo: "Bilancio in rosso",
    descrizione: "Il presidente impone di vendere giocatori per almeno {CIFRA_M} entro la prossima finestra di mercato.",
    categoria: "Società & Finanze",
    gravita: "Catastrofica",
  },
  {
    titolo: "Il giovane scalpita",
    descrizione: "{GIOVANE} chiede spazio, altrimenti chiederà la cessione: deve giocare almeno 30 minuti nelle prossime {PARTITE} partite.",
    categoria: "Partita & Spogliatoio",
    gravita: "Bassa",
  },
];

export const MODELLO_CSV = imprevistiToCsv(ESEMPI_MODELLO);
