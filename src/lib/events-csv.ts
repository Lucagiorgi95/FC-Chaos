/**
 * Import/export degli imprevisti in formato CSV.
 *
 * Intestazione obbligatoria (ordine libero, maiuscole/accenti indifferenti):
 *   titolo, descrizione, categoria, gravita
 */
import { parseCsv, toCsv } from "@/lib/csv";
import { TAGS, type Categoria, type Gravita, type Imprevisto, type NuovoImprevisto } from "@/types";

export const COLONNE_CSV = ["titolo", "descrizione", "categoria", "gravita"] as const;
type Colonna = (typeof COLONNE_CSV)[number];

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
  "pre partita": "Pre-Partita",
  prepartita: "Pre-Partita",
  partita: "Pre-Partita",
  "societa e finanze": "Società & Finanze",
  societa: "Società & Finanze",
  finanze: "Società & Finanze",
  "spogliatoio e infortuni": "Spogliatoio & Infortuni",
  spogliatoio: "Spogliatoio & Infortuni",
  infortuni: "Spogliatoio & Infortuni",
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

/** Chiave per riconoscere i duplicati (stesso titolo e stessa descrizione). */
export const chiaveImprevisto = (i: Pick<Imprevisto, "titolo" | "descrizione">) =>
  `${chiave(i.titolo)}|${chiave(i.descrizione)}`;

export interface ErroreCsv {
  riga: number;
  messaggio: string;
}

export interface EsitoCsvImprevisti {
  imprevisti: NuovoImprevisto[];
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
  const indice = new Map<Colonna, number>();
  intestazione.campi.forEach((c, i) => {
    const k = chiave(c) as Colonna;
    if ((COLONNE_CSV as readonly string[]).includes(k) && !indice.has(k)) indice.set(k, i);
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
  const get = (campi: string[], col: Colonna) => (campi[indice.get(col)!] ?? "").trim();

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

    const nuovo: NuovoImprevisto = { titolo, descrizione, categoria, gravita };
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

export function imprevistiToCsv(imprevisti: readonly NuovoImprevisto[]): string {
  return toCsv([
    [...COLONNE_CSV],
    ...imprevisti.map((i) => [i.titolo, i.descrizione, i.categoria, i.gravita]),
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
    categoria: "Pre-Partita",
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
    categoria: "Spogliatoio & Infortuni",
    gravita: "Bassa",
  },
];

export const MODELLO_CSV = imprevistiToCsv(ESEMPI_MODELLO);
