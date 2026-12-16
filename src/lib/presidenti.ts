/**
 * Catalogo dei presidenti: caricato da src/config/presidenti.json e validato.
 * Qui non c'è logica per singolo presidente: solo lettura e controllo dei dati.
 */
import configurazione from "@/config/presidenti.json";
import { STIPENDIO_MAX } from "@/lib/campionato";
import type { Esito } from "@/lib/validation";
import {
  LEGHE,
  TONI,
  type Campionato,
  type Lega,
  type Presidente,
  type RegolaRinnovi,
  type RegolaStipendi,
  type RegolaTrasferimenti,
  type RegoleCambio,
  type Tono,
} from "@/types";

// ---------------------------------------------------------------------------
// Leghe ↔ campionati
// ---------------------------------------------------------------------------

const CAMPIONATO_DI_LEGA: Record<Lega, Campionato> = { A: "Serie A", B: "Serie B", C: "Serie C", D: "Serie D" };

export function campionatoDiLega(lega: Lega): Campionato {
  return CAMPIONATO_DI_LEGA[lega];
}

export function legaDiCampionato(campionato: Campionato): Lega {
  return LEGHE.find((l) => CAMPIONATO_DI_LEGA[l] === campionato)!;
}

/** Tetto stipendi del campionato di quella lega; null = nessun limite. */
export function tettoLega(lega: Lega): number | null {
  return STIPENDIO_MAX[campionatoDiLega(lega)];
}

// ---------------------------------------------------------------------------
// Validazione della configurazione
// ---------------------------------------------------------------------------

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === "object" && v !== null && !Array.isArray(v);
const isTesto = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const isIntMin = (v: unknown, min: number): v is number => Number.isInteger(v) && (v as number) >= min;
const isOpzIntMin = (v: unknown, min: number) => v === undefined || isIntMin(v, min);
const isOpzBool = (v: unknown) => v === undefined || typeof v === "boolean";

function erroreTrasferimenti(t: unknown): string | null {
  if (!isRec(t)) return "rules.transfers mancante";
  const v = t as RegolaTrasferimenti;
  if (v.mode === "loans_only") return null;
  if (v.mode === "free") return isOpzIntMin(v.max_permanent_per_window, 0) ? null : "max_permanent_per_window non valido";
  return `rules.transfers.mode sconosciuto: ${String(t.mode)}`;
}

function erroreStipendi(s: unknown, lega: Lega): string | null {
  if (!isRec(s)) return "rules.salary mancante";
  const v = s as RegolaStipendi;
  if (v.mode === "league_cap") return null;
  if (v.mode !== "fixed") return `rules.salary.mode sconosciuto: ${String(s.mode)}`;
  if (v.scope !== "whole_roster") return `rules.salary.scope sconosciuto: ${String(s.scope)}`;
  if (!isIntMin(v.value, 1)) return "rules.salary.value deve essere un intero positivo";
  const tetto = tettoLega(lega);
  if (tetto !== null && v.value >= tetto) {
    return `rules.salary.value (${v.value}) deve essere strettamente inferiore al tetto della Serie ${lega} (${tetto})`;
  }
  return null;
}

function erroreRinnovi(r: unknown): string | null {
  if (!isRec(r)) return "rules.renewals mancante";
  const v = r as RegolaRinnovi;
  if (v.mode === "standard" || v.mode === "last_year_only") return null;
  if (v.mode === "early") return isIntMin(v.max_per_season, 1) ? null : "renewals.max_per_season non valido";
  return `rules.renewals.mode sconosciuto: ${String(r.mode)}`;
}

function erroreCambio(c: unknown): string | null {
  if (!isRec(c)) return "change_rules mancante";
  const v = c as Partial<RegoleCambio>;
  if (!isIntMin(v.min_seasons, 0)) return "change_rules.min_seasons non valido";
  if (typeof v.allow_on_promotion !== "boolean" || typeof v.allow_on_relegation !== "boolean")
    return "change_rules.allow_on_promotion / allow_on_relegation devono essere true o false";
  if (!isOpzIntMin(v.cooldown_seasons, 0)) return "change_rules.cooldown_seasons non valido";
  if (!isOpzIntMin(v.max_position, 1)) return "change_rules.max_position non valido";
  if (!isOpzBool(v.require_category_change)) return "change_rules.require_category_change non valido";
  return null;
}

const CHIAVI_REGOLE = ["transfers", "salary", "renewals"] as const;

function errorePresidente(p: unknown): string | null {
  if (!isRec(p)) return "non è un oggetto";
  if (!isTesto(p.id)) return "id mancante";
  if (!(LEGHE as readonly unknown[]).includes(p.league)) return "league deve essere A, B, C o D";
  if (!(TONI as readonly unknown[]).includes(p.tone)) return "tone deve essere negative, neutral o positive";
  for (const k of ["name", "bio", "nationality", "motto"] as const) {
    if (!isTesto(p[k])) return `${k} mancante`;
  }
  if (!isIntMin(p.age, 18)) return "age non valida";
  if (!isOpzBool(p.placeholder)) return "placeholder deve essere true o false";
  if (
    p.portrait !== undefined &&
    !(isTesto(p.portrait) && /^\/[\w\-./]+\.(svg|png|jpe?g|webp)$/i.test(p.portrait) && !p.portrait.includes(".."))
  )
    return "portrait deve essere un percorso in public/ che inizia con / (svg, png, jpg o webp)";
  if (!isRec(p.rules)) return "rules mancante";
  // Solo i vincoli previsti: in particolare il budget di mercato non è modificabile da un presidente.
  const ignota = Object.keys(p.rules).find((k) => !(CHIAVI_REGOLE as readonly string[]).includes(k));
  if (ignota) return `rules.${ignota} non è un vincolo ammesso (solo ${CHIAVI_REGOLE.join(", ")})`;
  return (
    erroreTrasferimenti(p.rules.transfers) ??
    erroreStipendi(p.rules.salary, p.league as Lega) ??
    erroreRinnovi(p.rules.renewals) ??
    erroreCambio(p.change_rules)
  );
}

/**
 * Valida il catalogo: struttura di ogni carta, id unici e, per ogni lega,
 * esattamente un presidente per carattere (negative, neutral, positive).
 */
export function validaPresidenti(raw: unknown): Esito<Presidente[]> {
  const lista = isRec(raw) ? raw.presidenti : raw;
  if (!Array.isArray(lista)) return { ok: false, errore: "Elenco presidenti mancante." };

  for (const [i, p] of lista.entries()) {
    const e = errorePresidente(p);
    if (e) return { ok: false, errore: `Presidente n. ${i + 1}${isRec(p) && isTesto(p.id) ? ` (${p.id})` : ""}: ${e}.` };
  }
  const presidenti = lista as Presidente[];

  const ids = new Set<string>();
  for (const p of presidenti) {
    if (ids.has(p.id)) return { ok: false, errore: `Id duplicato: ${p.id}.` };
    ids.add(p.id);
  }

  for (const lega of LEGHE) {
    const toni = presidenti.filter((p) => p.league === lega).map((p) => p.tone);
    for (const tono of TONI) {
      const n = toni.filter((t) => t === tono).length;
      if (n !== 1) return { ok: false, errore: `Serie ${lega}: serve esattamente un presidente ${tono}, trovati ${n}.` };
    }
    if (toni.length !== TONI.length) return { ok: false, errore: `Serie ${lega}: servono 3 presidenti.` };
  }

  return { ok: true, dati: presidenti };
}

function caricaCatalogo(): readonly Presidente[] {
  const esito = validaPresidenti(configurazione);
  // Il file è parte dell'app: un errore qui è un errore di configurazione da correggere subito.
  if (!esito.ok) throw new Error(`Configurazione presidenti non valida: ${esito.errore}`);
  return esito.dati;
}

/** Catalogo validato dei 12 presidenti. */
export const PRESIDENTI: readonly Presidente[] = caricaCatalogo();

/** Ordine di visualizzazione delle carte di una lega. */
const ORDINE_TONO: Record<Tono, number> = { negative: 0, neutral: 1, positive: 2 };

export function presidentiDiLega(lega: Lega, catalogo: readonly Presidente[] = PRESIDENTI): Presidente[] {
  return catalogo.filter((p) => p.league === lega).sort((a, b) => ORDINE_TONO[a.tone] - ORDINE_TONO[b.tone]);
}

export function trovaPresidente(id: string, catalogo: readonly Presidente[] = PRESIDENTI): Presidente | null {
  return catalogo.find((p) => p.id === id) ?? null;
}
