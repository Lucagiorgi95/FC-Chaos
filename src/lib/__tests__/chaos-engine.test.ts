import { describe, expect, it } from "vitest";
import {
  CIFRA_MAX,
  CIFRA_MIN,
  PESI_GRAVITA,
  SEGNAPOSTO_ROSA_VUOTA,
  contieneTagGiocatore,
  creaRng,
  estraiImprevisto,
  estraiTag,
  filtraPerCategoria,
  generaImprevisto,
  giocatoriCoinvolti,
  imprevistiInCorso,
  limitaPartite,
  pickPesato,
  poolEstraibile,
  poolPerTag,
  probabilitaGravita,
  randomInt,
  risolviImprevisto,
  risorteggiaGiocatori,
  titolari,
  titoloGenerico,
  tokenizza,
} from "@/lib/chaos-engine";
import type { Categoria, Giocatore, Gravita, Imprevisto } from "@/types";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

let seq = 0;
function imp(gravita: Gravita, categoria: Categoria = "Partita & Spogliatoio", descrizione = "x"): Imprevisto {
  seq += 1;
  return { id: `i${seq}`, titolo: `Imp ${seq}`, descrizione, categoria, gravita };
}

function gioc(id: string, overall: number, eta: number, disponibile = true): Giocatore {
  return { id, nome: `Giocatore ${id}`, ruolo: "CEN", overall, eta, disponibile };
}

/** Rosa di 15: 13 senior (ovr 70–82) + 2 U21 (uno indisponibile). */
const rosa: Giocatore[] = [
  ...Array.from({ length: 13 }, (_, i) => gioc(`s${i}`, 70 + i, 25 + (i % 8))),
  gioc("y1", 65, 19),
  gioc("y2", 60, 20, false),
];

const catalogo: Imprevisto[] = [
  imp("Bassa", "Calciomercato"),
  imp("Bassa", "Partita & Spogliatoio"),
  imp("Bassa", "Partita & Spogliatoio"),
  imp("Media", "Calciomercato"),
  imp("Media", "Società & Finanze"),
  imp("Catastrofica", "Società & Finanze"),
];

function conta(rngSeed: number, n: number, pool: Imprevisto[]) {
  const rng = creaRng(rngSeed);
  const counts: Record<Gravita, number> = { Bassa: 0, Media: 0, Catastrofica: 0 };
  for (let i = 0; i < n; i++) {
    const e = estraiImprevisto(pool, "Tutte", rng);
    if (e) counts[e.gravita] += 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// Helpers random
// ---------------------------------------------------------------------------

describe("random helpers", () => {
  it("randomInt resta negli estremi inclusi", () => {
    const rng = creaRng(1);
    const visti = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const v = randomInt(1, 5, rng);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(5);
      visti.add(v);
    }
    expect(visti).toEqual(new Set([1, 2, 3, 4, 5]));
  });

  it("randomInt gestisce gli estremi di rng (0 e ~1)", () => {
    expect(randomInt(5, 50, () => 0)).toBe(5);
    expect(randomInt(5, 50, () => 0.999999)).toBe(50);
  });

  it("pickPesato ignora i pesi nulli e lancia se non c'è nulla da scegliere", () => {
    expect(pickPesato([{ valore: "a", peso: 0 }, { valore: "b", peso: 1 }], () => 0)).toBe("b");
    expect(() => pickPesato([{ valore: "a", peso: 0 }])).toThrow();
  });

  it("creaRng è deterministico per seed", () => {
    const a = creaRng(42);
    const b = creaRng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

// ---------------------------------------------------------------------------
// Estrazione ponderata
// ---------------------------------------------------------------------------

describe("estrazione ponderata", () => {
  it("i pesi base sono 65 / 27 / 8", () => {
    expect(PESI_GRAVITA).toEqual({ Bassa: 65, Media: 27, Catastrofica: 8 });
  });

  it("probabilità con tutte le gravità presenti = 0.65 / 0.27 / 0.08", () => {
    const p = probabilitaGravita(catalogo);
    expect(p.Bassa).toBeCloseTo(0.65);
    expect(p.Media).toBeCloseTo(0.27);
    expect(p.Catastrofica).toBeCloseTo(0.08);
  });

  it("normalizza i pesi quando una gravità manca", () => {
    const p = probabilitaGravita([imp("Bassa"), imp("Catastrofica")]);
    expect(p.Media).toBe(0);
    expect(p.Bassa).toBeCloseTo(65 / 73);
    expect(p.Catastrofica).toBeCloseTo(8 / 73);
    expect(p.Bassa + p.Catastrofica).toBeCloseTo(1);
  });

  it("pool vuoto → probabilità tutte a 0 ed estrazione null", () => {
    expect(probabilitaGravita([])).toEqual({ Bassa: 0, Media: 0, Catastrofica: 0 });
    expect(estraiImprevisto([], "Tutte")).toBeNull();
    expect(estraiImprevisto(catalogo, "Partita & Spogliatoio", creaRng(1))?.categoria).toBe("Partita & Spogliatoio");
  });

  it("su 1000 estrazioni rispetta la distribuzione 65/27/8", () => {
    const c = conta(2026, 1000, catalogo);
    expect(c.Bassa + c.Media + c.Catastrofica).toBe(1000);
    // Tolleranza ~3 deviazioni standard di una binomiale con n = 1000.
    expect(c.Bassa).toBeGreaterThan(605);
    expect(c.Bassa).toBeLessThan(695);
    expect(c.Media).toBeGreaterThan(228);
    expect(c.Media).toBeLessThan(312);
    expect(c.Catastrofica).toBeGreaterThan(55);
    expect(c.Catastrofica).toBeLessThan(105);
  });

  it("la distribuzione non dipende dal numero di imprevisti per gravità", () => {
    // 10 Bassa e 1 Catastrofica: conta la gravità, non la quantità.
    const pool = [...Array.from({ length: 10 }, () => imp("Bassa")), imp("Media"), imp("Catastrofica")];
    const c = conta(7, 1000, pool);
    expect(c.Catastrofica).toBeGreaterThan(55);
    expect(c.Catastrofica).toBeLessThan(105);
  });

  it("su più seed la distribuzione resta coerente", () => {
    for (const seed of [1, 99, 12345]) {
      const c = conta(seed, 1000, catalogo);
      expect(c.Bassa / 1000).toBeCloseTo(0.65, 1);
      expect(c.Media / 1000).toBeCloseTo(0.27, 1);
      expect(c.Catastrofica / 1000).toBeCloseTo(0.08, 1);
    }
  });

  it("con il filtro categoria estrae solo da quella categoria (normalizzando)", () => {
    const rng = creaRng(3);
    const c: Record<Gravita, number> = { Bassa: 0, Media: 0, Catastrofica: 0 };
    for (let i = 0; i < 1000; i++) {
      const e = estraiImprevisto(catalogo, "Società & Finanze", rng);
      expect(e?.categoria).toBe("Società & Finanze");
      if (e) c[e.gravita] += 1;
    }
    // Solo Media (27) e Catastrofica (8): attese 771 / 229 su 1000.
    expect(c.Bassa).toBe(0);
    expect(c.Media).toBeGreaterThan(730);
    expect(c.Media).toBeLessThan(812);
  });

  it("filtraPerCategoria con 'Tutte' restituisce tutto il catalogo", () => {
    expect(filtraPerCategoria(catalogo, "Tutte")).toHaveLength(catalogo.length);
    expect(filtraPerCategoria(catalogo, "Calciomercato")).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Parser dei tag
// ---------------------------------------------------------------------------

describe("parser dei tag", () => {
  it("estrae i tag in ordine e ignora quelli sconosciuti", () => {
    expect(estraiTag("{GIOCATORE} out {PARTITE} gare, multa {CIFRA_M} {BOH}")).toEqual([
      "GIOCATORE",
      "PARTITE",
      "CIFRA_M",
    ]);
  });

  it("tokenizza alternando testo e tag", () => {
    expect(tokenizza("A {TITOLARE} B")).toEqual([
      { tipo: "testo", valore: "A " },
      { tipo: "tag", tag: "TITOLARE" },
      { tipo: "testo", valore: " B" },
    ]);
    expect(tokenizza("")).toEqual([]);
  });

  it("riconosce la presenza di tag giocatore", () => {
    expect(contieneTagGiocatore("Multa di {CIFRA_M}")).toBe(false);
    expect(contieneTagGiocatore("{GIOVANE} promosso")).toBe(true);
  });

  it("{CIFRA_M} produce un intero tra 5 e 50 seguito da 'M €'", () => {
    const rng = creaRng(5);
    for (let i = 0; i < 300; i++) {
      const r = risolviImprevisto(imp("Bassa", "Calciomercato", "{CIFRA_M}"), rosa, rng);
      const m = /^(\d+)M €$/.exec(r.testo);
      expect(m).not.toBeNull();
      const n = Number(m![1]);
      expect(n).toBeGreaterThanOrEqual(CIFRA_MIN);
      expect(n).toBeLessThanOrEqual(CIFRA_MAX);
    }
  });

  it("{PARTITE} vale sempre 1", () => {
    const rng = creaRng(6);
    for (let i = 0; i < 50; i++) {
      expect(risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{PARTITE}"), rosa, rng).testo).toBe("1");
    }
  });

  it("{GIOCATORE} estrae solo giocatori disponibili", () => {
    const rng = creaRng(8);
    for (let i = 0; i < 300; i++) {
      const r = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOCATORE}"), rosa, rng);
      const seg = r.segmenti[0];
      expect(seg.tipo === "tag" && seg.giocatoreId).not.toBe("y2");
      expect(r.haTagGiocatore).toBe(true);
    }
  });

  it("{GIOCATORE} ripiega sull'intera rosa se nessuno è disponibile", () => {
    const tuttiOut = rosa.map((g) => ({ ...g, disponibile: false }));
    const r = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOCATORE}"), tuttiOut, creaRng(1));
    const seg = r.segmenti[0];
    expect(seg.tipo === "tag" && seg.giocatoreId).toBeTruthy();
    expect(r.avvisi.join(" ")).toMatch(/Nessun giocatore disponibile/);
  });

  it("{TITOLARE} estrae solo tra i primi 11 per overall", () => {
    const top = new Set(titolari(rosa).map((g) => g.id));
    expect(top.size).toBe(11);
    // I due più scarsi senior (ovr 70, 71) e gli U21 sono esclusi.
    expect(top.has("s0")).toBe(false);
    expect(top.has("s1")).toBe(false);
    expect(top.has("y1")).toBe(false);
    const rng = creaRng(9);
    for (let i = 0; i < 300; i++) {
      const seg = risolviImprevisto(imp("Media", "Partita & Spogliatoio", "{TITOLARE}"), rosa, rng).segmenti[0];
      expect(seg.tipo === "tag" && top.has(seg.giocatoreId!)).toBe(true);
    }
  });

  it("{GIOVANE} estrae un U21 disponibile, se presente", () => {
    const rng = creaRng(10);
    for (let i = 0; i < 100; i++) {
      const seg = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOVANE}"), rosa, rng).segmenti[0];
      expect(seg.tipo === "tag" && seg.giocatoreId).toBe("y1");
    }
  });

  it("{GIOVANE} usa un U21 indisponibile se è l'unico U21", () => {
    const soloY2 = rosa.filter((g) => g.id !== "y1");
    expect(poolPerTag("GIOVANE", soloY2).pool.map((g) => g.id)).toEqual(["y2"]);
  });

  it("{GIOVANE} ripiega su {GIOCATORE} con avviso se non ci sono U21", () => {
    const senior = rosa.filter((g) => g.eta > 21);
    const r = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOVANE} titolare"), senior, creaRng(2));
    const seg = r.segmenti[0];
    expect(seg.tipo === "tag" && seg.giocatoreId?.startsWith("s")).toBe(true);
    expect(r.avvisi.some((a) => a.includes("Under 21"))).toBe(true);
  });

  it("con rosa vuota usa un segnaposto e un avviso, senza lanciare", () => {
    const r = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOCATORE} e {TITOLARE}"), [], creaRng(1));
    expect(r.testo).toBe(`${SEGNAPOSTO_ROSA_VUOTA} e ${SEGNAPOSTO_ROSA_VUOTA}`);
    expect(r.avvisi.join(" ")).toMatch(/rosa è vuota/);
  });

  it("più tag giocatore nello stesso imprevisto → giocatori diversi quando possibile", () => {
    const rng = creaRng(11);
    for (let i = 0; i < 200; i++) {
      const r = risolviImprevisto(imp("Media", "Partita & Spogliatoio", "{GIOCATORE} litiga con {GIOCATORE}"), rosa, rng);
      const ids = r.segmenti.flatMap((s) => (s.tipo === "tag" && s.giocatoreId ? [s.giocatoreId] : []));
      expect(ids).toHaveLength(2);
      expect(ids[0]).not.toBe(ids[1]);
    }
  });

  it("il testo finale concatena i segmenti risolti", () => {
    const r = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "Fuori {PARTITE} gare."), rosa, () => 0);
    expect(r.testo).toBe("Fuori 1 gara.");
    expect(r.haTagGiocatore).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Risorteggio giocatore
// ---------------------------------------------------------------------------

describe("risorteggio giocatore", () => {
  const base = imp("Media", "Partita & Spogliatoio", "{GIOCATORE} out per {PARTITE} gare, multa {CIFRA_M}");

  it("mantiene imprevisto e valori numerici, cambia solo il giocatore", () => {
    const rng = creaRng(12);
    const r1 = risolviImprevisto(base, rosa, rng);
    for (let i = 0; i < 100; i++) {
      const r2 = risorteggiaGiocatori(r1, rosa, rng);
      expect(r2.imprevisto).toBe(r1.imprevisto);
      expect(r2.segmenti[2]).toEqual(r1.segmenti[2]); // {PARTITE}
      expect(r2.segmenti[4]).toEqual(r1.segmenti[4]); // {CIFRA_M}
      const prima = r1.segmenti[0];
      const dopo = r2.segmenti[0];
      expect(prima.tipo === "tag" && dopo.tipo === "tag").toBe(true);
      if (prima.tipo === "tag" && dopo.tipo === "tag") {
        expect(dopo.giocatoreId).not.toBe(prima.giocatoreId);
      }
    }
  });

  it("aggiorna il testo coerentemente", () => {
    const r1 = risolviImprevisto(base, rosa, creaRng(13));
    const r2 = risorteggiaGiocatori(r1, rosa, creaRng(14));
    const nome = r2.segmenti[0].valore;
    expect(r2.testo.startsWith(nome)).toBe(true);
  });

  it("con un solo candidato ripropone lo stesso giocatore", () => {
    const uno = [gioc("solo", 80, 30)];
    const r1 = risolviImprevisto(base, uno, creaRng(1));
    const r2 = risorteggiaGiocatori(r1, uno, creaRng(2));
    expect(r2.testo).toBe(r1.testo);
  });

  it("non modifica imprevisti senza tag giocatore", () => {
    const r1 = risolviImprevisto(imp("Bassa", "Società & Finanze", "Multa {CIFRA_M}"), rosa, creaRng(1));
    expect(risorteggiaGiocatori(r1, rosa, creaRng(2))).toBe(r1);
  });

  it("riflette le modifiche alla rosa (es. giocatore reso indisponibile)", () => {
    const r1 = risolviImprevisto(imp("Bassa", "Partita & Spogliatoio", "{GIOCATORE}"), rosa, creaRng(1));
    const soloS5 = rosa.map((g) => ({ ...g, disponibile: g.id === "s5" }));
    const r2 = risorteggiaGiocatori(r1, soloS5, creaRng(2));
    const seg = r2.segmenti[0];
    expect(seg.tipo === "tag" && seg.giocatoreId).toBe("s5");
  });
});

describe("generaImprevisto", () => {
  it("restituisce null con catalogo vuoto o categoria senza imprevisti", () => {
    expect(generaImprevisto([], rosa)).toBeNull();
    expect(generaImprevisto([imp("Bassa", "Calciomercato")], rosa, "Partita & Spogliatoio")).toBeNull();
  });

  it("estrae e risolve in un solo passaggio", () => {
    const r = generaImprevisto([imp("Bassa", "Partita & Spogliatoio", "{TITOLARE} squalificato")], rosa, "Tutte", creaRng(4));
    expect(r?.testo).toMatch(/^Giocatore s\d+ squalificato$/);
  });
});

describe("imprevisti in corso", () => {
  it("un imprevisto accettato non può ricapitare finché il vincolo è In Corso", () => {
    const a = imp("Bassa", "Partita & Spogliatoio");
    const b = imp("Bassa", "Partita & Spogliatoio");
    const esclusi = imprevistiInCorso([
      { imprevistoId: a.id, stato: "In Corso" },
      { imprevistoId: b.id, stato: "Completato" },
    ]);
    expect(poolEstraibile([a, b], "Tutte", esclusi)).toEqual([b]);
    for (let seed = 0; seed < 200; seed++) {
      expect(estraiImprevisto([a, b], "Tutte", creaRng(seed), esclusi)?.id).toBe(b.id);
    }
  });

  it("completato il vincolo, l'imprevisto torna estraibile", () => {
    const a = imp("Bassa");
    expect(generaImprevisto([a], rosa, "Tutte", creaRng(1), undefined, imprevistiInCorso([{ imprevistoId: a.id, stato: "In Corso" }]))).toBeNull();
    expect(generaImprevisto([a], rosa, "Tutte", creaRng(1), undefined, imprevistiInCorso([{ imprevistoId: a.id, stato: "Completato" }]))?.imprevisto.id).toBe(a.id);
  });
});

// ---------------------------------------------------------------------------
// Durata massima: una partita
// ---------------------------------------------------------------------------

describe("limitaPartite", () => {
  const P = "Partita & Spogliatoio" as const;

  it.each([
    ["titolare nelle prossime {PARTITE} partite.", "titolare nella prossima partita."],
    ["Nelle prossime 3 gare niente cambi.", "Nella prossima gara niente cambi."],
    ["fuori per le prossime due partite di fila", "fuori per la prossima partita"],
    ["squalificato per {PARTITE} partite", "squalificato per {PARTITE} partita"],
    ["squalificato per 4 giornate", "squalificato per 1 giornata"],
    ["{GIOCATORE} salta tre partite consecutive", "{GIOCATORE} salta 1 partita"],
  ])("%s → %s", (prima, dopo) => {
    expect(limitaPartite(prima, P)).toBe(dopo);
  });

  it("non tocca testi che non sono durate in partite", () => {
    for (const t of ["salta la prossima partita", "se vinci 3 partite", "per le prossime due finestre di mercato"]) {
      expect(limitaPartite(t, P)).toBe(t);
    }
  });

  it("fuori dalla categoria Partita limita solo il tag, non i numeri scritti a mano", () => {
    expect(limitaPartite("per 3 partite", "Società & Finanze")).toBe("per 3 partite");
    expect(limitaPartite("nelle prossime {PARTITE} partite", "Società & Finanze")).toBe("nella prossima partita");
  });
});

// ---------------------------------------------------------------------------
// Tag nel titolo
// ---------------------------------------------------------------------------

describe("tag nel titolo", () => {
  const rosa = Array.from({ length: 16 }, (_, i) => gioc(`t${i}`, 90 - i, 25));
  const conTitolo = (titolo: string, descrizione: string): Imprevisto => ({
    ...imp("Media", "Calciomercato", descrizione),
    titolo,
  });
  const assalto = conTitolo(
    "Assalto finale per {TITOLARE}",
    "Se ricevi un'offerta superiore a {CIFRA_M} per {TITOLARE}, devi accettarla senza negoziare.",
  );

  it("prende lo stesso giocatore della descrizione", () => {
    const rng = creaRng(21);
    for (let i = 0; i < 50; i++) {
      const r = risolviImprevisto(assalto, rosa, rng);
      const nome = r.segmenti.find((s) => s.tipo === "tag" && s.tag === "TITOLARE")!.valore;
      expect(r.titolo).toBe(`Assalto finale per ${nome}`);
    }
  });

  it("segue il giocatore quando viene risorteggiato", () => {
    const r1 = risolviImprevisto(assalto, rosa, creaRng(1));
    const r2 = risorteggiaGiocatori(r1, rosa, creaRng(2));
    expect(r2.titolo).not.toBe(r1.titolo);
    expect(r2.testo).toContain(r2.titolo.replace("Assalto finale per ", ""));
  });

  it("più giocatori: ogni comparsa segue quella corrispondente della descrizione", () => {
    const r = risolviImprevisto(conTitolo("{GIOCATORE} contro {GIOCATORE}", "{GIOCATORE} e {GIOCATORE} litigano."), rosa, creaRng(3));
    const nomi = r.segmenti.filter((s) => s.tipo === "tag").map((s) => s.valore);
    expect(r.titolo).toBe(`${nomi[0]} contro ${nomi[1]}`);
  });

  it("un tag presente solo nel titolo viene risolto, risorteggiato e registrato tra i coinvolti", () => {
    const r1 = risolviImprevisto(conTitolo("Caos per {GIOCATORE}", "Nessun acquisto."), rosa, creaRng(4));
    expect(r1.titolo).toMatch(/^Caos per Giocatore t/);
    expect(r1.haTagGiocatore).toBe(true);
    expect(giocatoriCoinvolti(r1)).toHaveLength(1);
    expect(risorteggiaGiocatori(r1, rosa, creaRng(5)).titolo).not.toBe(r1.titolo);
  });

  it("i giocatori presenti in titolo e descrizione non sono contati due volte", () => {
    expect(giocatoriCoinvolti(risolviImprevisto(assalto, rosa, creaRng(6)))).toHaveLength(1);
  });

  it("prima dell'estrazione il titolo usa un nome generico", () => {
    expect(titoloGenerico("Assalto finale per {TITOLARE}")).toBe("Assalto finale per un titolare");
  });
});
