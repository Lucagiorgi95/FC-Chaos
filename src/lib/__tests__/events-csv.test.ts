import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseCsv, rilevaSeparatore, toCsv } from "@/lib/csv";
import {
  ESEMPI_MODELLO,
  MODELLO_CSV,
  imprevistiToCsv,
  parseCategoria,
  parseCsvImprevisti,
  parseGravita,
} from "@/lib/events-csv";
import { IMPREVISTI_DEFAULT } from "@/lib/seed";

describe("parseCsv", () => {
  it("gestisce virgolette, separatori e a capo dentro i campi", () => {
    const righe = parseCsv('a,b\n"x, y","riga1\nriga2"\n"con ""virgolette""",z\n');
    expect(righe.map((r) => r.campi)).toEqual([
      ["a", "b"],
      ["x, y", "riga1\nriga2"],
      ['con "virgolette"', "z"],
    ]);
    expect(righe.map((r) => r.riga)).toEqual([1, 2, 4]);
  });

  it("rileva il punto e virgola (Excel italiano) e ignora il BOM", () => {
    expect(rilevaSeparatore("a;b;c\n1,2;3;4")).toBe(";");
    expect(parseCsv("﻿a;b\r\n1,5;2\r\n").map((r) => r.campi)).toEqual([
      ["a", "b"],
      ["1,5", "2"],
    ]);
  });

  it("ignora le righe vuote e accetta file senza a capo finale", () => {
    expect(parseCsv("a,b\n\n1,2").map((r) => r.campi)).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("toCsv e parseCsv sono inversi", () => {
    const dati = [["t", "d"], ["x, y", 'q "z"\nok']];
    expect(parseCsv(toCsv(dati)).map((r) => r.campi)).toEqual(dati);
  });
});

describe("alias categoria / gravità", () => {
  it("accetta forme abbreviate, maiuscole e senza accenti", () => {
    expect(parseCategoria("MERCATO")).toBe("Calciomercato");
    expect(parseCategoria("pre partita")).toBe("Partita & Spogliatoio");
    expect(parseCategoria("Societa e Finanze")).toBe("Società & Finanze");
    expect(parseCategoria("spogliatoio")).toBe("Partita & Spogliatoio");
    expect(parseGravita("CATASTROFICA")).toBe("Catastrofica");
    expect(parseGravita("rara")).toBe("Media");
    expect(parseCategoria("boh")).toBeNull();
    expect(parseGravita("")).toBeNull();
  });
});

describe("parseCsvImprevisti", () => {
  it("importa il modello e riconosce l'intestazione con accenti e in qualsiasi ordine", () => {
    const csv = "Gravità;Titolo;Categoria;Descrizione\nBassa;Ritardo;Partita & Spogliatoio;{GIOCATORE} arriva tardi\n";
    const r = parseCsvImprevisti(csv);
    expect(r.errori).toEqual([]);
    expect(r.imprevisti).toEqual([
      { titolo: "Ritardo", descrizione: "{GIOCATORE} arriva tardi", categoria: "Partita & Spogliatoio", gravita: "Bassa" },
    ]);
  });

  it("segnala le colonne mancanti", () => {
    const r = parseCsvImprevisti("titolo,descrizione\nA,B\n");
    expect(r.imprevisti).toEqual([]);
    expect(r.errori[0].messaggio).toMatch(/mancano le colonne categoria, gravita/);
  });

  it("riporta gli errori per riga e importa le righe valide", () => {
    const csv = [
      "titolo,descrizione,categoria,gravita",
      "Ok,Testo valido,Mercato,Media",
      ",Senza titolo,Mercato,Media",
      "Cat errata,Testo,Ufficio,Bassa",
      "Grav errata,Testo,Mercato,Altissima",
    ].join("\n");
    const r = parseCsvImprevisti(csv);
    expect(r.imprevisti.map((i) => i.titolo)).toEqual(["Ok"]);
    expect(r.errori.map((e) => e.riga)).toEqual([3, 4, 5]);
    expect(r.errori[0].messaggio).toMatch(/titolo mancante/);
    expect(r.errori[1].messaggio).toMatch(/categoria «Ufficio»/);
    expect(r.errori[2].messaggio).toMatch(/gravità «Altissima»/);
  });

  it("salta i duplicati del catalogo e quelli ripetuti nel file", () => {
    const seed = IMPREVISTI_DEFAULT[0];
    const csv = imprevistiToCsv([
      { ...seed, titolo: seed.titolo.toUpperCase() },
      { titolo: "Nuovo", descrizione: "x", categoria: "Partita & Spogliatoio", gravita: "Bassa" },
      { titolo: "Nuovo", descrizione: "x", categoria: "Partita & Spogliatoio", gravita: "Bassa" },
    ]);
    const r = parseCsvImprevisti(csv, IMPREVISTI_DEFAULT);
    expect(r.imprevisti.map((i) => i.titolo)).toEqual(["Nuovo"]);
    expect(r.duplicati.map((d) => d.riga)).toEqual([2, 4]);
  });

  it("avvisa dei tag sconosciuti senza scartare la riga", () => {
    const r = parseCsvImprevisti("titolo,descrizione,categoria,gravita\nA,{ALLENATORE} esonerato,Società,Catastrofica\n");
    expect(r.imprevisti).toHaveLength(1);
    expect(r.avvisi[0].messaggio).toMatch(/\{ALLENATORE\}/);
  });

  it("rifiuta testi troppo lunghi e gestisce file vuoti", () => {
    const lungo = "x".repeat(61);
    expect(parseCsvImprevisti(`titolo,descrizione,categoria,gravita\n${lungo},d,Mercato,Bassa`).errori[0].messaggio).toMatch(
      /titolo oltre 60/,
    );
    expect(parseCsvImprevisti("").errori[0].messaggio).toMatch(/vuoto/);
    expect(parseCsvImprevisti("titolo,descrizione,categoria,gravita\n").errori[0].messaggio).toMatch(/Nessun imprevisto/);
  });

  it("export → import ricostruisce il catalogo di esempio", () => {
    const r = parseCsvImprevisti(imprevistiToCsv(IMPREVISTI_DEFAULT));
    expect(r.errori).toEqual([]);
    expect(r.imprevisti).toEqual(
      IMPREVISTI_DEFAULT.map((i) => ({ titolo: i.titolo, descrizione: i.descrizione, categoria: i.categoria, gravita: i.gravita })),
    );
  });

  it("il modello scaricabile e public/modello-imprevisti.csv coincidono e sono validi", () => {
    expect(parseCsvImprevisti(MODELLO_CSV).imprevisti).toEqual(ESEMPI_MODELLO);
    const file = readFileSync(path.resolve("public/modello-imprevisti.csv"), "utf8");
    const r = parseCsvImprevisti(file);
    expect(r.errori).toEqual([]);
    expect(r.imprevisti).toEqual(ESEMPI_MODELLO);
  });
});
