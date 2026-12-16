import { describe, expect, it } from "vitest";
import { creaRng } from "@/lib/chaos-engine";
import { PRESIDENTI, presidentiDiLega } from "@/lib/presidenti";
import {
  campionatoDopo,
  chiudiStagione,
  descriviCondizioniCambio,
  descriviRegole,
  disponibilitaSorteggio,
  esitoPossibile,
  regoleEffettive,
  registraCambioCategoria,
  sorteggia,
  vincoloAdeguamento,
  type EsitoStagione,
} from "@/lib/societa";
import type { Campionato, Presidente, RegoleCambio, StatoSocieta } from "@/types";

/** Catalogo di test: la configurazione con alcune change_rules sostituite. */
function catalogoCon(modifiche: Record<string, Partial<RegoleCambio>>): Presidente[] {
  return PRESIDENTI.map((p) =>
    modifiche[p.id] ? { ...p, change_rules: { ...p.change_rules, ...modifiche[p.id] } } : p,
  );
}

const stato = (id: string, extra: Partial<StatoSocieta> = {}): StatoSocieta => ({
  active_president_id: id,
  league: id[0] as StatoSocieta["league"],
  seasons_in_charge: 0,
  ...extra,
});

function ok<T>(e: { ok: true; dati: T } | { ok: false; errore: string }): T {
  if (!e.ok) throw new Error(e.errore);
  return e.dati;
}

/** Chiude una stagione e restituisce stato e campionato nuovi. */
function stagione(s: StatoSocieta | undefined, c: Campionato, esito: EsitoStagione = "nessuno", posizione = 10) {
  return ok(chiudiStagione(s, c, { posizione, esito }));
}

describe("primo sorteggio", () => {
  it("sorteggia tra le 3 carte della lega, con probabilità uguale", () => {
    const d = disponibilitaSorteggio(undefined, "Serie B");
    expect(d).toMatchObject({ modalita: "primo", possibile: true, motivi: [] });
    expect(d.pool.map((p) => p.id)).toEqual(["B-neg-01", "B-neu-01", "B-pos-01"]);

    expect(ok(sorteggia(undefined, "Serie B", () => 0)).presidente.id).toBe("B-neg-01");
    expect(ok(sorteggia(undefined, "Serie B", () => 0.5)).presidente.id).toBe("B-neu-01");
    expect(ok(sorteggia(undefined, "Serie B", () => 0.99999)).presidente.id).toBe("B-pos-01");
  });

  it("la distribuzione è circa 33/33/33", () => {
    const rng = creaRng(11);
    const conta: Record<string, number> = {};
    const N = 6000;
    for (let i = 0; i < N; i++) {
      const id = ok(sorteggia(undefined, "Serie A", rng)).presidente.id;
      conta[id] = (conta[id] ?? 0) + 1;
    }
    expect(Object.keys(conta)).toHaveLength(3);
    for (const n of Object.values(conta)) expect(n / N).toBeGreaterThan(0.3);
  });

  it("crea lo stato con 0 stagioni di mandato e la lega del presidente", () => {
    const r = ok(sorteggia(undefined, "Serie C", () => 0));
    expect(r.stato).toEqual({ active_president_id: "C-neg-01", league: "C", seasons_in_charge: 0, replaced_previous: false });
    expect(r.precedente).toBeNull();
    expect(r.modalita).toBe("primo");
  });

  it("un presidente che non esiste più nella configurazione vale come nessun presidente", () => {
    const d = disponibilitaSorteggio(stato("X-zzz-99"), "Serie A");
    expect(d.modalita).toBe("primo");
    expect(regoleEffettive(stato("X-zzz-99"), "Serie D").presidente).toBeNull();
  });
});

describe("re-roll nella stessa lega", () => {
  it("è bloccato finché non sono passate le stagioni minime, con il motivo", () => {
    const d = disponibilitaSorteggio(stato("B-neu-01", { seasons_in_charge: 1 }), "Serie B");
    expect(d.modalita).toBe("reroll");
    expect(d.possibile).toBe(false);
    expect(d.motivi).toEqual(["Manca ancora 1 stagione di mandato (1 su 2)."]);

    const zero = disponibilitaSorteggio(stato("B-pos-01"), "Serie B");
    expect(zero.motivi[0]).toBe("Mancano ancora 3 stagioni di mandato (0 su 3).");

    const e = sorteggia(stato("B-neu-01", { seasons_in_charge: 1 }), "Serie B");
    expect(e.ok).toBe(false);
  });

  it("esclude il presidente attivo e sceglie 50/50 tra gli altri due", () => {
    const s = stato("A-neg-01", { seasons_in_charge: 1 });
    const d = disponibilitaSorteggio(s, "Serie A");
    expect(d.possibile).toBe(true);
    expect(d.pool.map((p) => p.id)).toEqual(["A-neu-01", "A-pos-01"]);

    expect(ok(sorteggia(s, "Serie A", () => 0.49)).presidente.id).toBe("A-neu-01");
    expect(ok(sorteggia(s, "Serie A", () => 0.5)).presidente.id).toBe("A-pos-01");

    const rng = creaRng(5);
    let neu = 0;
    for (let i = 0; i < 2000; i++) {
      const id = ok(sorteggia(s, "Serie A", rng)).presidente.id;
      expect(id).not.toBe("A-neg-01");
      if (id === "A-neu-01") neu++;
    }
    expect(neu / 2000).toBeGreaterThan(0.45);
    expect(neu / 2000).toBeLessThan(0.55);
  });

  it("il nuovo presidente sostituisce quello attivo e riparte da 0 stagioni", () => {
    const r = ok(sorteggia(stato("A-neg-01", { seasons_in_charge: 4, last_position: 2 }), "Serie A", () => 0));
    expect(r.precedente?.id).toBe("A-neg-01");
    expect(r.modalita).toBe("reroll");
    expect(r.stato).toEqual({ active_president_id: "A-neu-01", league: "A", seasons_in_charge: 0, replaced_previous: true });
  });

  it("applica il periodo di attesa solo a chi è arrivato dopo un cambio", () => {
    const cat = catalogoCon({ "C-neg-01": { min_seasons: 0, cooldown_seasons: 2 } });
    expect(disponibilitaSorteggio(stato("C-neg-01"), "Serie C", cat).possibile).toBe(true);
    const dopoCambio = disponibilitaSorteggio(stato("C-neg-01", { replaced_previous: true, seasons_in_charge: 1 }), "Serie C", cat);
    expect(dopoCambio.motivi).toEqual(["Dopo l'ultimo cambio di presidente bisogna aspettare 2 stagioni (1 su 2)."]);
  });

  it("richiede l'obiettivo di classifica nell'ultima stagione", () => {
    // A-pos-01: 3 stagioni ed entro il 4° posto.
    const senza = disponibilitaSorteggio(stato("A-pos-01", { seasons_in_charge: 3 }), "Serie A");
    expect(senza.motivi).toEqual(["Serve una stagione chiusa entro il 4° posto."]);
    const mancato = disponibilitaSorteggio(stato("A-pos-01", { seasons_in_charge: 3, last_position: 7 }), "Serie A");
    expect(mancato.motivi).toEqual(["Obiettivo non raggiunto: ultima stagione al 7° posto, serve almeno il 4°."]);
    expect(disponibilitaSorteggio(stato("A-pos-01", { seasons_in_charge: 3, last_position: 4 }), "Serie A").possibile).toBe(true);
  });

  it("con require_category_change il re-roll è sempre bloccato", () => {
    const cat = catalogoCon({ "D-neg-01": { require_category_change: true } });
    const d = disponibilitaSorteggio(stato("D-neg-01", { seasons_in_charge: 5 }), "Serie D", cat);
    expect(d.motivi).toEqual(["Tonino Spicci si cambia solo dopo una promozione o una retrocessione."]);
  });

  it("mostra tutte le condizioni mancanti insieme", () => {
    const d = disponibilitaSorteggio(stato("A-pos-01", { seasons_in_charge: 1, last_position: 9 }), "Serie A");
    expect(d.motivi).toHaveLength(2);
  });
});

describe("promozione e retrocessione", () => {
  it("chiudere la stagione aggiunge una stagione di mandato e salva la posizione", () => {
    const r = stagione(stato("B-neu-01"), "Serie B", "nessuno", 6);
    expect(r.campionato).toBe("Serie B");
    expect(r.stato).toMatchObject({ seasons_in_charge: 1, last_position: 6 });
    expect(r.stato?.category_change).toBeUndefined();
  });

  it("con i vincoli rispettati si sorteggia tra le 3 carte della nuova lega", () => {
    const r = stagione(stato("B-neg-01"), "Serie B", "promozione", 1);
    expect(r.campionato).toBe("Serie A");
    expect(r.stato).toMatchObject({ league: "B", category_change: { direction: "promotion", seasons_since: 0 } });

    const d = disponibilitaSorteggio(r.stato, r.campionato);
    expect(d).toMatchObject({ modalita: "nuova_lega", possibile: true });
    expect(d.pool.map((p) => p.id)).toEqual(["A-neg-01", "A-neu-01", "A-pos-01"]);

    const nuovo = ok(sorteggia(r.stato, r.campionato, () => 0.99));
    expect(nuovo.stato).toEqual({ active_president_id: "A-pos-01", league: "A", seasons_in_charge: 0, replaced_previous: true });
  });

  it("promozione nella stessa stagione del sorteggio: il presidente resta se i vincoli non sono rispettati", () => {
    // Sorteggio a inizio stagione del positivo (3 stagioni minime), promozione a fine stagione.
    const iniziale = ok(sorteggia(undefined, "Serie C", () => 0.99)).stato;
    const r = stagione(iniziale, "Serie C", "promozione", 1);
    expect(r.campionato).toBe("Serie B");
    expect(r.stato?.active_president_id).toBe("C-pos-01");

    const d = disponibilitaSorteggio(r.stato, r.campionato);
    expect(d.modalita).toBe("nuova_lega");
    expect(d.possibile).toBe(false);
    expect(d.motivi).toEqual(["Mancano ancora 2 stagioni di mandato (1 su 3)."]);
    // Le sue regole restano in vigore nella nuova lega.
    expect(regoleEffettive(r.stato, r.campionato).presidente?.id).toBe("C-pos-01");
  });

  it("appena i vincoli sono rispettati il sorteggio nella nuova lega diventa disponibile", () => {
    let s: StatoSocieta | undefined = stato("C-pos-01", { seasons_in_charge: 1 });
    let c: Campionato = "Serie C";
    ({ stato: s, campionato: c } = stagione(s, c, "promozione"));
    expect(disponibilitaSorteggio(s, c).possibile).toBe(false);
    ({ stato: s, campionato: c } = stagione(s, c));
    expect(c).toBe("Serie B");
    const d = disponibilitaSorteggio(s, c);
    expect(d).toMatchObject({ modalita: "nuova_lega", possibile: true });
    expect(d.pool).toHaveLength(3);
  });

  it("senza allow_on_relegation il presidente resta almeno una stagione nella nuova lega", () => {
    // B-pos-01: allow_on_relegation false.
    const r = stagione(stato("B-pos-01", { seasons_in_charge: 5 }), "Serie B", "retrocessione", 18);
    const d = disponibilitaSorteggio(r.stato, r.campionato);
    expect(d.possibile).toBe(false);
    expect(d.motivi).toEqual(["Dopo la retrocessione Thomas Reinholt resta almeno una stagione in Serie C."]);

    const dopo = stagione(r.stato, r.campionato);
    expect(disponibilitaSorteggio(dopo.stato, dopo.campionato).possibile).toBe(true);
  });

  it("tornando nella lega del presidente si torna al re-roll", () => {
    const giu = stagione(stato("B-neg-01", { seasons_in_charge: 1 }), "Serie B", "retrocessione");
    const su = stagione(giu.stato, giu.campionato, "promozione");
    expect(su.campionato).toBe("Serie B");
    expect(su.stato?.category_change).toBeUndefined();
    expect(disponibilitaSorteggio(su.stato, su.campionato).modalita).toBe("reroll");
  });

  it("anche un cambio di campionato manuale conta come cambio di categoria", () => {
    expect(registraCambioCategoria(stato("C-neu-01"), "Serie D")?.category_change).toEqual({
      direction: "relegation",
      seasons_since: 0,
    });
    expect(registraCambioCategoria(undefined, "Serie D")).toBeUndefined();
  });

  it("senza presidente la stagione si chiude e il campionato cambia lo stesso", () => {
    const r = stagione(undefined, "Serie D", "promozione", 1);
    expect(r).toEqual({ stato: undefined, campionato: "Serie C" });
    expect(disponibilitaSorteggio(r.stato, r.campionato).modalita).toBe("primo");
  });

  it("rifiuta posizioni non valide ed esiti impossibili", () => {
    expect(chiudiStagione(undefined, "Serie B", { posizione: 0, esito: "nessuno" }).ok).toBe(false);
    expect(chiudiStagione(undefined, "Serie B", { posizione: 2.5, esito: "nessuno" }).ok).toBe(false);
    expect(chiudiStagione(undefined, "Serie A", { posizione: 1, esito: "promozione" }).ok).toBe(false);
    expect(chiudiStagione(undefined, "Serie D", { posizione: 20, esito: "retrocessione" }).ok).toBe(false);
    expect(esitoPossibile("Serie B", "promozione")).toBe(true);
    expect(campionatoDopo("Serie A", "retrocessione")).toBe("Serie B");
  });
});

describe("regole effettive", () => {
  it("senza presidente valgono solo le regole di lega", () => {
    expect(regoleEffettive(undefined, "Serie B")).toMatchObject({
      presidente: null,
      tettoLega: 15000,
      bloccoPresidente: null,
      tettoStipendio: 15000,
      transfers: { mode: "free" },
    });
  });

  it("il negativo blocca gli stipendi sotto il tetto e permette solo prestiti", () => {
    const r = regoleEffettive(stato("B-neg-01"), "Serie B");
    expect(r.tettoStipendio).toBe(8000);
    expect(r.tettoStipendio!).toBeLessThan(r.tettoLega!);
    expect(r.transfers).toEqual({ mode: "loans_only" });
  });

  it("in Serie A il blocco del negativo vale anche senza tetto di lega", () => {
    expect(regoleEffettive(stato("A-neg-01"), "Serie A")).toMatchObject({ tettoLega: null, tettoStipendio: 60000 });
  });

  it("dopo una retrocessione vale il più basso tra blocco e tetto della nuova lega", () => {
    expect(regoleEffettive(stato("A-neg-01"), "Serie D").tettoStipendio).toBe(1500);
  });

  it("neutro e positivo: stipendi liberi fino al tetto di lega", () => {
    expect(regoleEffettive(stato("C-neu-01"), "Serie C").tettoStipendio).toBe(5000);
    expect(regoleEffettive(stato("C-pos-01"), "Serie C")).toMatchObject({ tettoStipendio: 5000, transfers: { mode: "free" } });
  });

  it("il blocco decade quando il negativo non è più attivo", () => {
    const s = stato("B-neg-01", { seasons_in_charge: 1 });
    const nuovo = ok(sorteggia(s, "Serie B", () => 0)).stato;
    expect(regoleEffettive(nuovo, "Serie B")).toMatchObject({ bloccoPresidente: null, tettoStipendio: 15000 });
  });
});

describe("testi delle carte", () => {
  it("descrive i vincoli del negativo", () => {
    const neg = presidentiDiLega("B")[0];
    const v = descriviRegole(neg);
    expect(v.map((x) => x.titolo)).toEqual(["Solo prestiti", "Stipendi bloccati", "Rinnovi in scadenza"]);
    expect(v[1].testo).toBe("Acquisti e rinnovi mai sopra 8.000 € a settimana, su tutta la rosa.");
    expect(v.every((x) => x.restrittivo)).toBe(true);
  });

  it("descrive neutro e positivo e non parla mai di budget", () => {
    const [, neu, pos] = presidentiDiLega("A");
    expect(descriviRegole(neu)[0].testo).toMatch(/Al massimo 2 acquisti a titolo definitivo/);
    expect(descriviRegole(pos).map((x) => x.titolo)).toEqual(["Acquisti liberi", "Stipendi liberi", "Rinnovi anticipati"]);
    expect(descriviRegole(pos)[1].testo).toBe("Nessun limite in Serie A.");
    for (const p of PRESIDENTI) {
      expect(descriviRegole(p).map((x) => x.testo).join(" ")).not.toMatch(/budget/i);
    }
  });

  it("la riga «Per cambiarmi» nasce dalle change_rules", () => {
    expect(descriviCondizioniCambio(presidentiDiLega("A")[0])).toBe(
      "Per cambiarmi: almeno 1 stagione di mandato · promozione e retrocessione valgono subito.",
    );
    expect(descriviCondizioniCambio(presidentiDiLega("A")[2])).toBe(
      "Per cambiarmi: almeno 3 stagioni di mandato · una stagione chiusa entro il 4° posto · promozione e retrocessione valgono subito.",
    );
    expect(descriviCondizioniCambio(presidentiDiLega("B")[2])).toBe(
      "Per cambiarmi: almeno 3 stagioni di mandato · dopo una retrocessione resto almeno una stagione.",
    );
  });
});

describe("adeguamento stipendi", () => {
  it("solo un presidente che blocca gli stipendi crea il vincolo", () => {
    const [neg, neu] = presidentiDiLega("C");
    expect(vincoloAdeguamento(neu, "Serie C")).toBeNull();
    const v = vincoloAdeguamento(neg, "Serie C")!;
    expect(v.imprevistoId).toBe("presidente:C-neg-01");
    expect(v.testo).toMatch(/3\.000 € a settimana/);
    expect(v.testo).toMatch(/fino al prossimo rinnovo o alla cessione/);
  });
});
