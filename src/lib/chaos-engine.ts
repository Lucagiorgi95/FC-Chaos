/**
 * FC Chaos — motore logico puro (nessuna dipendenza da React o dallo store).
 *
 * 1. Estrazione ponderata: si sceglie prima la GRAVITÀ con pesi 65/27/8
 *    (normalizzati sulle sole gravità presenti nel pool filtrato), poi un
 *    imprevisto in modo uniforme all'interno di quella gravità.
 * 2. Parser dei tag: titolo e descrizione vengono spezzati in segmenti (testo /
 *    tag) e ogni tag viene risolto attingendo dalla rosa attiva.
 *
 * Tutte le funzioni accettano un `rng` iniettabile per test deterministici.
 */

import {
  GRAVITA,
  TAGS,
  TAG_GIOCATORE,
  type Attivazione,
  type Campionato,
  type Categoria,
  type FiltroCategoria,
  type GiocatoreEreditato,
  type Giocatore,
  type Gravita,
  type Imprevisto,
  type ImprevistoRisolto,
  type Rng,
  type Segmento,
  type Tag,
  type TagGiocatore,
  type VoceStorico,
} from "@/types";
import { CAMPIONATO_DEFAULT } from "@/lib/staff";
import { estraiCifra, estraiStipendio, formattaCifra, formattaStipendio } from "@/lib/campionato";

// ---------------------------------------------------------------------------
// Costanti
// ---------------------------------------------------------------------------

export const PESI_GRAVITA: Readonly<Record<Gravita, number>> = {
  Bassa: 65,
  Media: 27,
  Catastrofica: 8,
};

/** Fascia di {CIFRA_M} in Serie A, in milioni (nelle altre leghe vedi FASCIA_CIFRA). */
export const CIFRA_MIN = 5;
export const CIFRA_MAX = 50;
/** Durata massima degli imprevisti legati alle partite: è anche il valore di {PARTITE}. */
export const PARTITE_MAX = 1;
export const ETA_MAX_GIOVANE = 21;
export const NUM_TITOLARI = 11;
export const SEGNAPOSTO_ROSA_VUOTA = "[rosa vuota]";

const TAG_REGEX = new RegExp(`\\{(${TAGS.join("|")})\\}`, "g");

// ---------------------------------------------------------------------------
// Random helpers
// ---------------------------------------------------------------------------

/** Intero uniforme in [min, max] (estremi inclusi). */
export function randomInt(min: number, max: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

/** Elemento uniforme di un array non vuoto. */
export function pickUniforme<T>(items: readonly T[], rng: Rng = Math.random): T {
  if (items.length === 0) throw new Error("pickUniforme: array vuoto");
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

/** Scelta pesata generica. I pesi <= 0 sono ignorati. */
export function pickPesato<T>(
  voci: readonly { valore: T; peso: number }[],
  rng: Rng = Math.random,
): T {
  const valide = voci.filter((v) => v.peso > 0);
  if (valide.length === 0) throw new Error("pickPesato: nessuna voce con peso positivo");
  const totale = valide.reduce((acc, v) => acc + v.peso, 0);
  let soglia = rng() * totale;
  for (const v of valide) {
    soglia -= v.peso;
    if (soglia < 0) return v.valore;
  }
  return valide[valide.length - 1].valore;
}

/** PRNG deterministico (mulberry32) per test e riproducibilità. */
export function creaRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Estrazione ponderata
// ---------------------------------------------------------------------------

export function filtraPerCategoria(
  imprevisti: readonly Imprevisto[],
  filtro: FiltroCategoria,
): Imprevisto[] {
  return filtro === "Tutte" ? [...imprevisti] : imprevisti.filter((i) => i.categoria === filtro);
}

/**
 * Id degli imprevisti con un vincolo ancora "In Corso" nello storico:
 * non possono essere estratti di nuovo finché il vincolo non è completato.
 */
export function imprevistiInCorso(storico: readonly Pick<VoceStorico, "imprevistoId" | "stato">[]): Set<string> {
  return new Set(storico.filter((v) => v.stato === "In Corso").map((v) => v.imprevistoId));
}

/**
 * Imprevisti estraibili a caso: filtro categoria, esclusi quelli "solo seguito"
 * e quelli in `esclusi` (vincoli ancora in corso).
 */
export function poolEstraibile(
  imprevisti: readonly Imprevisto[],
  filtro: FiltroCategoria,
  esclusi: ReadonlySet<string> = new Set(),
): Imprevisto[] {
  return filtraPerCategoria(imprevisti, filtro).filter((i) => !i.soloSeguito && !esclusi.has(i.id));
}

/**
 * Probabilità effettive (0–1) di ciascuna gravità per il pool dato:
 * le gravità assenti valgono 0 e i pesi restanti sono normalizzati.
 */
export function probabilitaGravita(pool: readonly Imprevisto[]): Record<Gravita, number> {
  const presenti = new Set(pool.map((i) => i.gravita));
  const totale = GRAVITA.reduce((acc, g) => acc + (presenti.has(g) ? PESI_GRAVITA[g] : 0), 0);
  const out = { Bassa: 0, Media: 0, Catastrofica: 0 } satisfies Record<Gravita, number>;
  if (totale === 0) return out;
  for (const g of GRAVITA) out[g] = presenti.has(g) ? PESI_GRAVITA[g] / totale : 0;
  return out;
}

/**
 * Estrae un imprevisto dal catalogo filtrato per categoria (esclusi i "solo
 * seguito" e gli id in `esclusi`). Restituisce `null` se il pool è vuoto.
 */
export function estraiImprevisto(
  imprevisti: readonly Imprevisto[],
  filtro: FiltroCategoria = "Tutte",
  rng: Rng = Math.random,
  esclusi: ReadonlySet<string> = new Set(),
): Imprevisto | null {
  const pool = poolEstraibile(imprevisti, filtro, esclusi);
  if (pool.length === 0) return null;
  const prob = probabilitaGravita(pool);
  const gravita = pickPesato(
    GRAVITA.map((g) => ({ valore: g, peso: prob[g] })),
    rng,
  );
  return pickUniforme(
    pool.filter((i) => i.gravita === gravita),
    rng,
  );
}

// ---------------------------------------------------------------------------
// Parser dei tag
// ---------------------------------------------------------------------------

export function isTagGiocatore(tag: Tag): tag is TagGiocatore {
  return (TAG_GIOCATORE as readonly string[]).includes(tag);
}

/** Tag presenti nella descrizione, nell'ordine in cui compaiono. */
export function estraiTag(testo: string): Tag[] {
  return Array.from(testo.matchAll(TAG_REGEX), (m) => m[1] as Tag);
}

export function contieneTagGiocatore(testo: string): boolean {
  return estraiTag(testo).some(isTagGiocatore);
}

type Token = { tipo: "testo"; valore: string } | { tipo: "tag"; tag: Tag };

/** Spezza la descrizione in token testo/tag. I tag sconosciuti restano testo. */
export function tokenizza(testo: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of testo.matchAll(TAG_REGEX)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ tipo: "testo", valore: testo.slice(last, idx) });
    out.push({ tipo: "tag", tag: m[1] as Tag });
    last = idx + m[0].length;
  }
  if (last < testo.length) out.push({ tipo: "testo", valore: testo.slice(last) });
  return out;
}

/** Come mostrare un tag quando il valore non è ancora stato estratto. */
const NOME_GENERICO: Readonly<Record<Tag, string>> = {
  GIOCATORE: "un giocatore",
  TITOLARE: "un titolare",
  GIOVANE: "un giovane",
  CIFRA_M: "una cifra",
  STIPENDIO: "uno stipendio",
  PARTITE: String(PARTITE_MAX),
};

/** Titolo leggibile di un imprevisto non ancora estratto: "Assalto finale per un titolare". */
export function titoloGenerico(titolo: string): string {
  return tokenizza(titolo)
    .map((t) => (t.tipo === "testo" ? t.valore : NOME_GENERICO[t.tag]))
    .join("");
}

/**
 * Titolo salvato con i tag ancora da sostituire (versioni precedenti): usa i
 * giocatori registrati nel vincolo, altrimenti un nome generico.
 */
export function titoloDaGiocatori(
  titolo: string,
  giocatori: readonly GiocatoreEreditato[],
  rosa: readonly Giocatore[],
): string {
  const visti = new Map<Tag, number>();
  return tokenizza(titolo)
    .map((t) => {
      if (t.tipo === "testo") return t.valore;
      const n = visti.get(t.tag) ?? 0;
      visti.set(t.tag, n + 1);
      const id = giocatori.filter((g) => g.tag === t.tag)[n]?.giocatoreId;
      return rosa.find((g) => g.id === id)?.nome ?? NOME_GENERICO[t.tag];
    })
    .join("");
}

// ---------------------------------------------------------------------------
// Durata massima: una partita
// ---------------------------------------------------------------------------

const PARTITA_SINGOLARE: Readonly<Record<string, string>> = {
  partite: "partita",
  gare: "gara",
  giornate: "giornata",
};
const ARTICOLO_SINGOLARE: Readonly<Record<string, string>> = {
  le: "la",
  nelle: "nella",
  delle: "della",
  alle: "alla",
  dalle: "dalla",
};
const NUMERO = "\\d+|due|tre|quattro|cinque|sei|sette|otto|nove|dieci";
const CODA = "(partite|gare|giornate)\\b(?: consecutive| di fila)?";

const regexProssime = (numero: string) =>
  new RegExp(`\\b(le|nelle|delle|alle|dalle) prossime (?:${numero}) ${CODA}`, "gi");
const PROSSIME_TAG = regexProssime("\\{PARTITE\\}");
const PROSSIME_NUMERO = regexProssime(NUMERO);
const PARTITE_TAG = new RegExp(`\\{PARTITE\\} ${CODA}`, "gi");
const PER_NUMERO = new RegExp(`\\b(per|salta|salterà|saltare|squalifica di) (?:${NUMERO}) ${CODA}`, "gi");

/** Conserva l'eventuale maiuscola iniziale. */
const comeOriginale = (originale: string, nuovo: string) =>
  originale[0] === originale[0].toUpperCase() ? nuovo[0].toUpperCase() + nuovo.slice(1) : nuovo;

/**
 * Riporta a una sola partita le durate scritte nel testo, al singolare:
 * "nelle prossime {PARTITE} partite" → "nella prossima partita". I numeri scritti
 * a mano ("per 3 partite") si limitano solo negli imprevisti "Partita & Spogliatoio".
 */
export function limitaPartite(testo: string, categoria: Categoria): string {
  const prossima = (_: string, articolo: string, nome: string) =>
    `${comeOriginale(articolo, ARTICOLO_SINGOLARE[articolo.toLowerCase()])} prossima ${PARTITA_SINGOLARE[nome.toLowerCase()]}`;
  const conTag = testo
    .replace(PROSSIME_TAG, prossima)
    .replace(PARTITE_TAG, (_, nome: string) => `{PARTITE} ${PARTITA_SINGOLARE[nome.toLowerCase()]}`);
  if (categoria !== "Partita & Spogliatoio") return conTag;
  return conTag
    .replace(PROSSIME_NUMERO, prossima)
    .replace(PER_NUMERO, (_, prima: string, nome: string) => `${prima} ${PARTITE_MAX} ${PARTITA_SINGOLARE[nome.toLowerCase()]}`);
}

export function segmentiATesto(segmenti: readonly Segmento[]): string {
  return segmenti.map((s) => s.valore).join("");
}

/** I primi 11 della rosa per overall decrescente (a parità, ordine alfabetico). */
export function titolari(rosa: readonly Giocatore[]): Giocatore[] {
  return [...rosa]
    .sort((a, b) => b.overall - a.overall || a.nome.localeCompare(b.nome))
    .slice(0, NUM_TITOLARI);
}

interface PoolGiocatori {
  pool: Giocatore[];
  avviso?: string;
}

/** Calcola il pool di candidati per un tag giocatore, applicando i fallback. */
export function poolPerTag(tag: TagGiocatore, rosa: readonly Giocatore[]): PoolGiocatori {
  const disponibili = rosa.filter((g) => g.disponibile);
  const generico = (): PoolGiocatori =>
    disponibili.length > 0
      ? { pool: disponibili }
      : {
          pool: [...rosa],
          avviso:
            rosa.length > 0
              ? "Nessun giocatore disponibile: estratto dall'intera rosa."
              : undefined,
        };

  switch (tag) {
    case "GIOCATORE":
      return generico();
    case "TITOLARE":
      return { pool: titolari(rosa) };
    case "GIOVANE": {
      const giovani = rosa.filter((g) => g.eta <= ETA_MAX_GIOVANE);
      const giovaniDisponibili = giovani.filter((g) => g.disponibile);
      if (giovaniDisponibili.length > 0) return { pool: giovaniDisponibili };
      if (giovani.length > 0) return { pool: giovani };
      const fallback = generico();
      return {
        pool: fallback.pool,
        avviso:
          rosa.length > 0
            ? `Nessun Under ${ETA_MAX_GIOVANE} in rosa: {GIOVANE} sostituito con un giocatore qualsiasi.`
            : undefined,
      };
    }
  }
}

/**
 * Sceglie un giocatore dal pool evitando, se possibile, gli id esclusi
 * (giocatori già usati nello stesso imprevisto o estratti in precedenza).
 */
function scegliGiocatore(
  pool: readonly Giocatore[],
  esclusi: ReadonlySet<string>,
  rng: Rng,
): Giocatore | null {
  if (pool.length === 0) return null;
  const liberi = pool.filter((g) => !esclusi.has(g.id));
  return pickUniforme(liberi.length > 0 ? liberi : pool, rng);
}

function risolviTagNumerico(
  tag: Exclude<Tag, TagGiocatore>,
  rng: Rng,
  campionato: Campionato,
  tettoStipendio: number | null,
): string {
  switch (tag) {
    case "CIFRA_M":
      return formattaCifra(estraiCifra(campionato, rng));
    case "STIPENDIO":
      return formattaStipendio(estraiStipendio(campionato, rng, tettoStipendio));
    case "PARTITE":
      return String(PARTITE_MAX);
  }
}

/** Risolve un singolo tag giocatore. `evita` = id da non ripetere se possibile. */
function risolviTagGiocatore(
  tag: TagGiocatore,
  rosa: readonly Giocatore[],
  usati: Set<string>,
  avvisi: Set<string>,
  rng: Rng,
  evita?: string,
): Segmento {
  const { pool, avviso } = poolPerTag(tag, rosa);
  if (avviso) avvisi.add(avviso);
  const esclusi = new Set(usati);
  if (evita) esclusi.add(evita);
  const scelto = scegliGiocatore(pool, esclusi, rng);
  if (!scelto) {
    avvisi.add("La rosa è vuota: aggiungi giocatori in «La Mia Rosa».");
    return { tipo: "tag", tag, valore: SEGNAPOSTO_ROSA_VUOTA };
  }
  usati.add(scelto.id);
  return { tipo: "tag", tag, valore: scelto.nome, giocatoreId: scelto.id };
}

/**
 * Prende un giocatore ereditato (catena): prima uno dello stesso tag, poi uno
 * qualsiasi, nell'ordine in cui erano stati estratti. Solo se è ancora in rosa.
 */
function prendiEreditato(
  tag: TagGiocatore,
  ereditati: GiocatoreEreditato[],
  rosa: readonly Giocatore[],
): Giocatore | null {
  const inRosa = (e: GiocatoreEreditato) => rosa.some((g) => g.id === e.giocatoreId);
  const idx = ereditati.findIndex((e) => e.tag === tag && inRosa(e));
  const scelta = idx >= 0 ? idx : ereditati.findIndex(inRosa);
  if (scelta < 0) return null;
  const [e] = ereditati.splice(scelta, 1);
  return rosa.find((g) => g.id === e.giocatoreId) ?? null;
}

/**
 * Risolve i tag del titolo: la n-esima comparsa di un tag prende il valore della
 * n-esima comparsa dello stesso tag nella descrizione. `nuovo` risolve i tag
 * presenti solo nel titolo.
 */
function risolviTitolo<T extends { tipo: "tag"; tag: Tag }>(
  pezzi: readonly ({ tipo: "testo"; valore: string } | T)[],
  descrizione: readonly Segmento[],
  nuovo: (pezzo: T) => Segmento,
): Segmento[] {
  const visti = new Map<Tag, number>();
  return pezzi.map((p) => {
    if (p.tipo === "testo") return p;
    const n = visti.get(p.tag) ?? 0;
    visti.set(p.tag, n + 1);
    return descrizione.filter((s) => s.tipo === "tag" && s.tag === p.tag)[n] ?? nuovo(p);
  });
}

/**
 * Risolve tutti i tag del titolo e della descrizione di un imprevisto.
 * `ereditati`: giocatori del vincolo che ha generato questo seguito; i tag
 * giocatore li riusano (stesse persone della catena) finché ce ne sono.
 * `campionato`: calibra le cifre ({CIFRA_M}, {STIPENDIO}) sull'importanza della lega.
 * `tettoStipendio`: tetto effettivo (lega e presidente); {STIPENDIO} non lo supera mai.
 */
export function risolviImprevisto(
  imprevisto: Imprevisto,
  rosa: readonly Giocatore[],
  rng: Rng = Math.random,
  ereditati: readonly GiocatoreEreditato[] = [],
  campionato: Campionato = CAMPIONATO_DEFAULT,
  tettoStipendio: number | null = null,
): ImprevistoRisolto {
  const usati = new Set<string>();
  const avvisi = new Set<string>();
  const daEreditare = [...ereditati];
  let haTagGiocatore = false;

  const risolvi = (tok: Extract<Token, { tipo: "tag" }>): Segmento => {
    if (isTagGiocatore(tok.tag)) {
      haTagGiocatore = true;
      const erede = prendiEreditato(tok.tag, daEreditare, rosa);
      if (erede && !usati.has(erede.id)) {
        usati.add(erede.id);
        return { tipo: "tag", tag: tok.tag, valore: erede.nome, giocatoreId: erede.id };
      }
      return risolviTagGiocatore(tok.tag, rosa, usati, avvisi, rng);
    }
    return { tipo: "tag", tag: tok.tag, valore: risolviTagNumerico(tok.tag, rng, campionato, tettoStipendio) };
  };

  const { categoria } = imprevisto;
  const segmenti = tokenizza(limitaPartite(imprevisto.descrizione, categoria)).map((tok) =>
    tok.tipo === "testo" ? tok : risolvi(tok),
  );
  const segmentiTitolo = risolviTitolo(tokenizza(limitaPartite(imprevisto.titolo, categoria)), segmenti, risolvi);

  return {
    imprevisto,
    titolo: segmentiATesto(segmentiTitolo),
    segmentiTitolo,
    segmenti,
    testo: segmentiATesto(segmenti),
    avvisi: [...avvisi],
    haTagGiocatore,
  };
}

/**
 * Risorteggia SOLO i tag giocatore, mantenendo lo stesso imprevisto e gli
 * stessi valori numerici. Se il pool lo consente, ogni slot riceve un
 * giocatore diverso da quello precedente.
 */
export function risorteggiaGiocatori(
  risolto: ImprevistoRisolto,
  rosa: readonly Giocatore[],
  rng: Rng = Math.random,
): ImprevistoRisolto {
  if (!risolto.haTagGiocatore) return risolto;
  const usati = new Set<string>();
  const avvisi = new Set<string>();

  const risorteggia = (seg: Segmento): Segmento =>
    seg.tipo === "tag" && isTagGiocatore(seg.tag)
      ? risolviTagGiocatore(seg.tag, rosa, usati, avvisi, rng, seg.giocatoreId)
      : seg;
  const segmenti = risolto.segmenti.map(risorteggia);
  // Il titolo segue i nuovi giocatori della descrizione.
  const segmentiTitolo = risolviTitolo(risolto.segmentiTitolo, segmenti, risorteggia);

  return {
    ...risolto,
    titolo: segmentiATesto(segmentiTitolo),
    segmentiTitolo,
    segmenti,
    testo: segmentiATesto(segmenti),
    avvisi: [...avvisi],
  };
}

// ---------------------------------------------------------------------------
// Catene di eventi
// ---------------------------------------------------------------------------

/** Giocatori estratti da un imprevisto risolto, nell'ordine del testo. */
export function giocatoriDaSegmenti(segmenti: readonly Segmento[]): GiocatoreEreditato[] {
  return segmenti.flatMap((s) =>
    s.tipo === "tag" && s.giocatoreId && isTagGiocatore(s.tag) ? [{ tag: s.tag, giocatoreId: s.giocatoreId }] : [],
  );
}

/** Giocatori della descrizione, più quelli che compaiono solo nel titolo. */
export function giocatoriCoinvolti(r: Pick<ImprevistoRisolto, "segmenti" | "segmentiTitolo">): GiocatoreEreditato[] {
  const testo = giocatoriDaSegmenti(r.segmenti);
  const ids = new Set(testo.map((g) => g.giocatoreId));
  return [...testo, ...giocatoriDaSegmenti(r.segmentiTitolo).filter((g) => !ids.has(g.giocatoreId))];
}

/**
 * Tira il dado per il seguito di `imprevisto` al momento `attivazione`.
 * Restituisce l'imprevisto successivo se la catena scatta, altrimenti null.
 */
export function tiraSeguito(
  imprevisto: Pick<Imprevisto, "seguito">,
  attivazione: Attivazione,
  catalogo: readonly Imprevisto[],
  rng: Rng = Math.random,
): Imprevisto | null {
  const s = imprevisto.seguito;
  if (!s || s.attivazione !== attivazione) return null;
  const prossimo = catalogo.find((i) => i.id === s.imprevistoId);
  if (!prossimo) return null;
  return rng() * 100 < s.probabilita ? prossimo : null;
}

/** Pipeline completa: filtro (ed esclusioni) → estrazione ponderata → risoluzione tag. */
export function generaImprevisto(
  imprevisti: readonly Imprevisto[],
  rosa: readonly Giocatore[],
  filtro: FiltroCategoria = "Tutte",
  rng: Rng = Math.random,
  campionato: Campionato = CAMPIONATO_DEFAULT,
  esclusi: ReadonlySet<string> = new Set(),
  tettoStipendio: number | null = null,
): ImprevistoRisolto | null {
  const imp = estraiImprevisto(imprevisti, filtro, rng, esclusi);
  return imp ? risolviImprevisto(imp, rosa, rng, [], campionato, tettoStipendio) : null;
}
