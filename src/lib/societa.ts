/**
 * Società: sorteggio del presidente, condizioni di cambio, chiusura della stagione
 * e regole economiche effettive. Logica pura (RNG iniettabile), guidata solo dai
 * dati di configurazione: `rules` per mercato e stipendi, `change_rules` per i cambi.
 */
import { formattaStipendio, STIPENDIO_MAX } from "@/lib/campionato";
import {
  campionatoDiLega,
  legaDiCampionato,
  PRESIDENTI,
  presidentiDiLega,
  trovaPresidente,
} from "@/lib/presidenti";
import { campionatoDi } from "@/lib/staff";
import type { Esito } from "@/lib/validation";
import {
  CAMPIONATI,
  LEGHE,
  type Campionato,
  type Carriera,
  type DirezioneCambio,
  type Presidente,
  type RegolaRinnovi,
  type RegolaTrasferimenti,
  type Rng,
  type StatoSocieta,
} from "@/types";

type Catalogo = readonly Presidente[];

// ---------------------------------------------------------------------------
// Stato
// ---------------------------------------------------------------------------

/**
 * Stato utilizzabile: undefined se non c'è presidente o se l'id salvato non
 * esiste più nella configurazione (in quel caso si riparte dal primo sorteggio).
 */
export function statoValido(stato: StatoSocieta | undefined, catalogo: Catalogo = PRESIDENTI): StatoSocieta | undefined {
  return stato && trovaPresidente(stato.active_president_id, catalogo) ? stato : undefined;
}

export function presidenteAttivo(stato: StatoSocieta | undefined, catalogo: Catalogo = PRESIDENTI): Presidente | null {
  return stato ? trovaPresidente(stato.active_president_id, catalogo) : null;
}

// ---------------------------------------------------------------------------
// Testi
// ---------------------------------------------------------------------------

const stagioni = (n: number) => `${n} ${n === 1 ? "stagione" : "stagioni"}`;
const ordinale = (n: number) => `${n}°`;
const NOME_DIREZIONE: Record<DirezioneCambio, string> = { promotion: "la promozione", relegation: "la retrocessione" };

// ---------------------------------------------------------------------------
// Disponibilità del sorteggio
// ---------------------------------------------------------------------------

/**
 * - primo: nessun presidente, 3 carte del campionato attuale.
 * - nuova_lega: la squadra ha cambiato categoria, 3 carte del nuovo campionato.
 * - reroll: stessa lega, il presidente attivo è escluso (2 carte).
 */
export type ModalitaSorteggio = "primo" | "nuova_lega" | "reroll";

export interface Disponibilita {
  modalita: ModalitaSorteggio;
  possibile: boolean;
  /** Condizioni non ancora rispettate (vuoto se il sorteggio è possibile). */
  motivi: string[];
  /** Carte tra cui si sorteggia, con probabilità uguale. */
  pool: Presidente[];
}

/** Condizioni di `change_rules` non rispettate, in ordine di lettura. */
function motiviBlocco(
  stato: StatoSocieta,
  p: Presidente,
  modalita: ModalitaSorteggio,
  campionato: Campionato,
): string[] {
  const r = p.change_rules;
  const motivi: string[] = [];
  const fatte = stato.seasons_in_charge;

  if (fatte < r.min_seasons) {
    const mancano = r.min_seasons - fatte;
    motivi.push(`${mancano === 1 ? "Manca" : "Mancano"} ancora ${stagioni(mancano)} di mandato (${fatte} su ${r.min_seasons}).`);
  }

  const attesa = stato.replaced_previous ? (r.cooldown_seasons ?? 0) : 0;
  if (fatte < attesa) {
    motivi.push(`Dopo l'ultimo cambio di presidente bisogna aspettare ${stagioni(attesa)} (${fatte} su ${attesa}).`);
  }

  if (r.max_position !== undefined) {
    if (stato.last_position === undefined) {
      motivi.push(`Serve una stagione chiusa entro il ${ordinale(r.max_position)} posto.`);
    } else if (stato.last_position > r.max_position) {
      motivi.push(
        `Obiettivo non raggiunto: ultima stagione al ${ordinale(stato.last_position)} posto, serve almeno il ${ordinale(r.max_position)}.`,
      );
    }
  }

  if (modalita === "reroll" && r.require_category_change) {
    motivi.push(`${p.name} si cambia solo dopo una promozione o una retrocessione.`);
  }

  const cc = stato.category_change;
  if (modalita === "nuova_lega" && cc && cc.seasons_since < 1) {
    const consentito = cc.direction === "promotion" ? r.allow_on_promotion : r.allow_on_relegation;
    if (!consentito) {
      motivi.push(`Dopo ${NOME_DIREZIONE[cc.direction]} ${p.name} resta almeno una stagione in ${campionato}.`);
    }
  }

  return motivi;
}

/** Dice se il sorteggio è possibile nel campionato attuale della squadra, e tra quali carte. */
export function disponibilitaSorteggio(
  stato: StatoSocieta | undefined,
  campionato: Campionato,
  catalogo: Catalogo = PRESIDENTI,
): Disponibilita {
  const lega = legaDiCampionato(campionato);
  const carte = presidentiDiLega(lega, catalogo);
  const valido = statoValido(stato, catalogo);
  const attivo = presidenteAttivo(valido, catalogo);

  if (!valido || !attivo) return { modalita: "primo", possibile: true, motivi: [], pool: carte };

  const modalita: ModalitaSorteggio = valido.league === lega ? "reroll" : "nuova_lega";
  const pool = modalita === "reroll" ? carte.filter((p) => p.id !== attivo.id) : carte;
  const motivi = motiviBlocco(valido, attivo, modalita, campionato);
  return { modalita, possibile: motivi.length === 0, motivi, pool };
}

// ---------------------------------------------------------------------------
// Sorteggio
// ---------------------------------------------------------------------------

export interface RisultatoSorteggio {
  stato: StatoSocieta;
  presidente: Presidente;
  /** Presidente sostituito (null al primo sorteggio). */
  precedente: Presidente | null;
  modalita: ModalitaSorteggio;
}

/** Sorteggia il presidente, con probabilità uguale tra le carte del pool. */
export function sorteggia(
  stato: StatoSocieta | undefined,
  campionato: Campionato,
  rng: Rng = Math.random,
  catalogo: Catalogo = PRESIDENTI,
): Esito<RisultatoSorteggio> {
  const d = disponibilitaSorteggio(stato, campionato, catalogo);
  if (!d.possibile) return { ok: false, errore: d.motivi.join(" ") };
  if (d.pool.length === 0) return { ok: false, errore: "Nessun presidente disponibile per questo campionato." };

  const presidente = d.pool[Math.min(d.pool.length - 1, Math.floor(rng() * d.pool.length))];
  const precedente = presidenteAttivo(statoValido(stato, catalogo), catalogo);
  return {
    ok: true,
    dati: {
      stato: {
        active_president_id: presidente.id,
        league: presidente.league,
        seasons_in_charge: 0,
        replaced_previous: precedente !== null,
      },
      presidente,
      precedente,
      modalita: d.modalita,
    },
  };
}

// ---------------------------------------------------------------------------
// Cambio di categoria e fine stagione
// ---------------------------------------------------------------------------

/**
 * Aggiorna lo stato quando il campionato della squadra cambia (fine stagione o
 * pagina Regole). Il presidente resta in carica: il cambio apre solo,
 * condizioni permettendo, il sorteggio nella nuova lega.
 */
export function registraCambioCategoria(
  stato: StatoSocieta | undefined,
  nuovo: Campionato,
): StatoSocieta | undefined {
  if (!stato) return stato;
  const lega = legaDiCampionato(nuovo);
  const { category_change: _vecchio, ...resto } = stato;
  void _vecchio;
  if (lega === stato.league) return resto;
  const direction: DirezioneCambio = LEGHE.indexOf(lega) < LEGHE.indexOf(stato.league) ? "promotion" : "relegation";
  return { ...resto, category_change: { direction, seasons_since: 0 } };
}

export const ESITI_STAGIONE = ["nessuno", "promozione", "retrocessione"] as const;
export type EsitoStagione = (typeof ESITI_STAGIONE)[number];

export const POSIZIONE_MIN = 1;
export const POSIZIONE_MAX = 40;

/** true se l'esito è possibile in quel campionato (niente promozione dalla A, niente retrocessione dalla D). */
export function esitoPossibile(campionato: Campionato, esito: EsitoStagione): boolean {
  const i = CAMPIONATI.indexOf(campionato);
  if (esito === "promozione") return i > 0;
  if (esito === "retrocessione") return i < CAMPIONATI.length - 1;
  return true;
}

export function campionatoDopo(campionato: Campionato, esito: EsitoStagione): Campionato {
  const i = CAMPIONATI.indexOf(campionato);
  if (esito === "promozione" && i > 0) return CAMPIONATI[i - 1];
  if (esito === "retrocessione" && i < CAMPIONATI.length - 1) return CAMPIONATI[i + 1];
  return campionato;
}

/**
 * Chiude la stagione: +1 stagione di mandato, posizione finale registrata e,
 * con promozione o retrocessione, nuovo campionato della squadra.
 */
export function chiudiStagione(
  stato: StatoSocieta | undefined,
  campionato: Campionato,
  { posizione, esito }: { posizione: number; esito: EsitoStagione },
): Esito<{ stato: StatoSocieta | undefined; campionato: Campionato }> {
  if (!Number.isInteger(posizione) || posizione < POSIZIONE_MIN || posizione > POSIZIONE_MAX) {
    return { ok: false, errore: `La posizione deve essere un numero da ${POSIZIONE_MIN} a ${POSIZIONE_MAX}.` };
  }
  if (!esitoPossibile(campionato, esito)) {
    return { ok: false, errore: `In ${campionato} non è possibile la ${esito}.` };
  }

  const giocata: StatoSocieta | undefined = stato && {
    ...stato,
    seasons_in_charge: stato.seasons_in_charge + 1,
    last_position: posizione,
    ...(stato.category_change
      ? { category_change: { ...stato.category_change, seasons_since: stato.category_change.seasons_since + 1 } }
      : {}),
  };
  const nuovo = campionatoDopo(campionato, esito);
  return {
    ok: true,
    dati: { stato: nuovo === campionato ? giocata : registraCambioCategoria(giocata, nuovo), campionato: nuovo },
  };
}

// ---------------------------------------------------------------------------
// Regole effettive (lette da mercato e stipendi)
// ---------------------------------------------------------------------------

export interface RegoleEffettive {
  presidente: Presidente | null;
  /** Tetto del campionato; null = nessun limite. */
  tettoLega: number | null;
  /** Blocco imposto dal presidente; null se non c'è. */
  bloccoPresidente: number | null;
  /** Tetto da rispettare in acquisti e rinnovi: il più basso tra lega e presidente. */
  tettoStipendio: number | null;
  transfers: RegolaTrasferimenti;
  renewals: RegolaRinnovi;
}

/** Combina le regole del campionato con le `rules` del presidente attivo. Senza presidente valgono solo quelle di lega. */
export function regoleEffettive(
  stato: StatoSocieta | undefined,
  campionato: Campionato,
  catalogo: Catalogo = PRESIDENTI,
): RegoleEffettive {
  const presidente = presidenteAttivo(statoValido(stato, catalogo), catalogo);
  const tettoLega = STIPENDIO_MAX[campionato];
  const salary = presidente?.rules.salary;
  const bloccoPresidente = salary?.mode === "fixed" ? salary.value : null;
  const tettoStipendio =
    bloccoPresidente === null ? tettoLega : tettoLega === null ? bloccoPresidente : Math.min(tettoLega, bloccoPresidente);
  return {
    presidente,
    tettoLega,
    bloccoPresidente,
    tettoStipendio,
    transfers: presidente?.rules.transfers ?? { mode: "free" },
    renewals: presidente?.rules.renewals ?? { mode: "standard" },
  };
}

/** Regole effettive della carriera: campionato attuale e presidente in carica. */
export function regoleCarriera(c: Pick<Carriera, "campionato" | "societa">): RegoleEffettive {
  return regoleEffettive(c.societa, campionatoDi(c));
}

// ---------------------------------------------------------------------------
// Descrizioni per la UI (generate dai dati, mai per singolo presidente)
// ---------------------------------------------------------------------------

export type TipoVincolo = "transfers" | "salary" | "renewals";

export interface VincoloDescritto {
  tipo: TipoVincolo;
  titolo: string;
  testo: string;
  /** true se è un limite, false se è libero o un vantaggio. */
  restrittivo: boolean;
}

/**
 * Vincoli di gioco della carta. Con `campionato` (quello della squadra) lo
 * stipendio bloccato tiene conto anche del tetto di lega, se è più basso.
 */
export function descriviRegole(p: Presidente, campionato: Campionato = campionatoDiLega(p.league)): VincoloDescritto[] {
  const { transfers, salary, renewals } = p.rules;
  const tettoLega = STIPENDIO_MAX[campionato];
  const out: VincoloDescritto[] = [];

  if (transfers.mode === "loans_only") {
    out.push({ tipo: "transfers", titolo: "Solo prestiti", testo: "Nessun acquisto a titolo definitivo.", restrittivo: true });
  } else if (transfers.max_permanent_per_window !== undefined) {
    const n = transfers.max_permanent_per_window;
    out.push({
      tipo: "transfers",
      titolo: "Acquisti limitati",
      testo: `Al massimo ${n} ${n === 1 ? "acquisto" : "acquisti"} a titolo definitivo per finestra di mercato. Prestiti liberi.`,
      restrittivo: true,
    });
  } else {
    out.push({ tipo: "transfers", titolo: "Acquisti liberi", testo: "Nessun limite agli acquisti.", restrittivo: false });
  }

  if (salary.mode === "fixed") {
    const tetto = tettoLega === null ? salary.value : Math.min(salary.value, tettoLega);
    out.push({
      tipo: "salary",
      titolo: "Stipendi bloccati",
      testo: `Acquisti e rinnovi mai sopra ${formattaStipendio(tetto)}, su tutta la rosa.`,
      restrittivo: true,
    });
  } else {
    out.push({
      tipo: "salary",
      titolo: "Stipendi liberi",
      testo:
        tettoLega === null
          ? `Nessun limite in ${campionato}.`
          : `Fino al tetto di ${campionato}: ${formattaStipendio(tettoLega)}.`,
      restrittivo: false,
    });
  }

  if (renewals.mode === "last_year_only") {
    out.push({ tipo: "renewals", titolo: "Rinnovi in scadenza", testo: "Solo nell'ultimo anno di contratto.", restrittivo: true });
  } else if (renewals.mode === "early") {
    const n = renewals.max_per_season;
    out.push({
      tipo: "renewals",
      titolo: "Rinnovi anticipati",
      testo: `Fino a ${n} ${n === 1 ? "rinnovo" : "rinnovi"} a stagione anche prima dell'ultimo anno di contratto.`,
      restrittivo: false,
    });
  } else {
    out.push({ tipo: "renewals", titolo: "Rinnovi liberi", testo: "Nessun vincolo sui rinnovi.", restrittivo: false });
  }

  return out;
}

/** Riga "Per cambiarmi: …" dalle `change_rules`. */
export function descriviCondizioniCambio(p: Presidente): string {
  const r = p.change_rules;
  const parti: string[] = [];
  if (r.min_seasons > 0) parti.push(`almeno ${stagioni(r.min_seasons)} di mandato`);
  if (r.cooldown_seasons) parti.push(`attesa di ${stagioni(r.cooldown_seasons)} se sono arrivato dopo un altro presidente`);
  if (r.max_position !== undefined) parti.push(`una stagione chiusa entro il ${ordinale(r.max_position)} posto`);
  if (r.require_category_change) parti.push("una promozione o una retrocessione");

  // Dalla A non si sale e dalla D non si scende: lì quella regola non conta.
  const p1 = r.allow_on_promotion || p.league === "A";
  const p2 = r.allow_on_relegation || p.league === "D";
  if (p1 && p2) parti.push("promozione e retrocessione valgono subito");
  else if (p1) parti.push("dopo una retrocessione resto almeno una stagione");
  else if (p2) parti.push("dopo una promozione resto almeno una stagione");
  else parti.push("dopo un cambio di categoria resto almeno una stagione");

  return `Per cambiarmi: ${parti.join(" · ")}.`;
}

// ---------------------------------------------------------------------------
// Vincolo di adeguamento stipendi (Storico & Vincoli)
// ---------------------------------------------------------------------------

/** Prefisso dell'`imprevistoId` dei vincoli creati dalla società (non sono imprevisti del catalogo). */
export const PREFISSO_VINCOLO_PRESIDENTE = "presidente:";

export function isVincoloPresidente(imprevistoId: string): boolean {
  return imprevistoId.startsWith(PREFISSO_VINCOLO_PRESIDENTE);
}

/**
 * Regola di adeguamento quando un presidente blocca gli stipendi: chi guadagna
 * già di più tiene il contratto fino al rinnovo o alla cessione; da subito
 * nessun acquisto o rinnovo sopra il blocco. null se il presidente non blocca nulla.
 */
export function vincoloAdeguamento(
  p: Presidente,
  campionato: Campionato,
): { imprevistoId: string; titolo: string; testo: string } | null {
  if (p.rules.salary.mode !== "fixed") return null;
  const tettoLega = STIPENDIO_MAX[campionato];
  const tetto = tettoLega === null ? p.rules.salary.value : Math.min(p.rules.salary.value, tettoLega);
  const cifra = formattaStipendio(tetto);
  return {
    imprevistoId: `${PREFISSO_VINCOLO_PRESIDENTE}${p.id}`,
    titolo: "Stipendi bloccati dal presidente",
    testo:
      `${p.name} blocca gli stipendi a ${cifra}: nessun acquisto o rinnovo può superarli. ` +
      `Chi oggi guadagna di più tiene il contratto attuale fino al prossimo rinnovo o alla cessione, ` +
      `poi rinnova al massimo a ${cifra}. Il blocco decade quando ${p.name} lascia il club.`,
  };
}
