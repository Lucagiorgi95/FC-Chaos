import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import configurazione from "@/config/presidenti.json";
import {
  campionatoDiLega,
  legaDiCampionato,
  PRESIDENTI,
  presidentiDiLega,
  tettoLega,
  trovaPresidente,
  validaPresidenti,
} from "@/lib/presidenti";
import { CAMPIONATI, LEGHE, TONI } from "@/types";

/** Copia profonda della configurazione da modificare nei test. */
const copia = (): { presidenti: Record<string, unknown>[] } => JSON.parse(JSON.stringify(configurazione));

const errore = (raw: unknown) => {
  const e = validaPresidenti(raw);
  return e.ok ? null : e.errore;
};

describe("configurazione dei presidenti", () => {
  it("contiene 12 carte: in ogni lega un negativo, un neutro e un positivo", () => {
    expect(PRESIDENTI).toHaveLength(12);
    for (const lega of LEGHE) {
      const carte = presidentiDiLega(lega);
      expect(carte.map((p) => p.tone)).toEqual([...TONI]);
      expect(carte.every((p) => p.league === lega)).toBe(true);
    }
  });

  it("le carte sono segnaposto marcati", () => {
    expect(PRESIDENTI.every((p) => p.placeholder === true)).toBe(true);
    expect(configurazione._nota).toMatch(/SEGNAPOSTO/);
  });

  it("ogni stipendio bloccato è strettamente sotto il tetto della sua lega", () => {
    for (const p of PRESIDENTI) {
      if (p.rules.salary.mode !== "fixed") continue;
      expect(p.rules.salary.value).toBeGreaterThan(0);
      const tetto = tettoLega(p.league);
      if (tetto !== null) expect(p.rules.salary.value).toBeLessThan(tetto);
    }
  });

  it("rispetta gli archetipi: negativo solo prestiti e stipendi bloccati, gli altri liberi fino al tetto", () => {
    for (const p of PRESIDENTI) {
      if (p.tone === "negative") {
        expect(p.rules.transfers.mode).toBe("loans_only");
        expect(p.rules.salary).toMatchObject({ mode: "fixed", scope: "whole_roster" });
      } else {
        expect(p.rules.transfers.mode).toBe("free");
        expect(p.rules.salary.mode).toBe("league_cap");
      }
      if (p.tone === "positive") expect(p.rules.renewals.mode).toBe("early");
    }
  });

  it("difficoltà di cambio crescente: negativo < neutro < positivo", () => {
    for (const lega of LEGHE) {
      const [neg, neu, pos] = presidentiDiLega(lega).map((p) => p.change_rules.min_seasons);
      expect(neg).toBeLessThan(neu);
      expect(neu).toBeLessThan(pos);
    }
  });

  it("ogni carta ha un ritratto che esiste in public/", () => {
    for (const p of PRESIDENTI) {
      expect(p.portrait).toBe(`/presidenti/${p.id}.jpg`);
      expect(existsSync(join(process.cwd(), "public", p.portrait!))).toBe(true);
    }
  });

  it("nessuna carta ha vincoli sul budget di mercato", () => {
    for (const p of PRESIDENTI) expect(Object.keys(p.rules).sort()).toEqual(["renewals", "salary", "transfers"]);
  });

  it("i limiti agli acquisti del neutro sono più duri in A che in D", () => {
    const limite = (lega: (typeof LEGHE)[number]) => {
      const t = presidentiDiLega(lega)[1].rules.transfers;
      return t.mode === "free" ? t.max_permanent_per_window! : 0;
    };
    expect(limite("A")).toBeLessThan(limite("D"));
  });
});

describe("validaPresidenti", () => {
  it("accetta la configurazione fornita", () => {
    expect(errore(configurazione)).toBeNull();
  });

  it("rifiuta uno stipendio bloccato uguale o superiore al tetto di lega", () => {
    const c = copia();
    const b = c.presidenti.find((p) => p.id === "B-neg-01")!;
    (b.rules as { salary: { value: number } }).salary.value = 15000;
    expect(errore(c)).toMatch(/strettamente inferiore al tetto della Serie B/);
    (b.rules as { salary: { value: number } }).salary.value = 14999;
    expect(errore(c)).toBeNull();
  });

  it("rifiuta uno stipendio bloccato nullo o negativo, anche in Serie A", () => {
    const c = copia();
    (c.presidenti[0].rules as { salary: { value: number } }).salary.value = 0;
    expect(errore(c)).toMatch(/intero positivo/);
  });

  it("rifiuta un vincolo sul budget", () => {
    const c = copia();
    (c.presidenti[0].rules as Record<string, unknown>).budget = { modifier: 0.5 };
    expect(errore(c)).toMatch(/rules\.budget non è un vincolo ammesso/);
  });

  it("rifiuta una lega senza uno dei tre caratteri", () => {
    const c = copia();
    c.presidenti.find((p) => p.id === "C-neu-01")!.tone = "positive";
    expect(errore(c)).toMatch(/Serie C: serve esattamente un presidente neutral, trovati 0/);
  });

  it("rifiuta id duplicati e modalità sconosciute", () => {
    const dup = copia();
    dup.presidenti[1].id = dup.presidenti[0].id;
    expect(errore(dup)).toMatch(/Id duplicato/);

    const modo = copia();
    (modo.presidenti[0].rules as { transfers: { mode: string } }).transfers.mode = "gratis";
    expect(errore(modo)).toMatch(/transfers\.mode sconosciuto/);
  });

  it("il ritratto è facoltativo ma, se c'è, è un'immagine in public/", () => {
    const senza = copia();
    delete senza.presidenti[0].portrait;
    expect(errore(senza)).toBeNull();
    for (const cattivo of ["presidenti/a.svg", "/presidenti/a.gif", "/../segreti.png", "https://x.it/a.png"]) {
      const c = copia();
      c.presidenti[0].portrait = cattivo;
      expect(errore(c)).toMatch(/portrait/);
    }
  });

  it("rifiuta change_rules non valide", () => {
    const c = copia();
    (c.presidenti[0].change_rules as Record<string, unknown>).min_seasons = -1;
    expect(errore(c)).toMatch(/min_seasons/);
  });

  it("rifiuta un file senza elenco", () => {
    expect(errore({})).toMatch(/Elenco presidenti mancante/);
  });
});

describe("leghe e campionati", () => {
  it("convertono avanti e indietro", () => {
    for (const c of CAMPIONATI) expect(campionatoDiLega(legaDiCampionato(c))).toBe(c);
    expect(legaDiCampionato("Serie C")).toBe("C");
  });

  it("trova un presidente per id", () => {
    expect(trovaPresidente("D-pos-01")?.league).toBe("D");
    expect(trovaPresidente("inesistente")).toBeNull();
  });
});
