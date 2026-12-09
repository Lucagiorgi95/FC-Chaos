import { describe, expect, it } from "vitest";
import { parseBulkRoster, parseRiga, parseRuolo } from "@/lib/roster-parser";

describe("parseRuolo", () => {
  it("accetta i ruoli canonici senza distinzione di maiuscole", () => {
    expect(parseRuolo("por")).toBe("POR");
    expect(parseRuolo(" Dif ")).toBe("DIF");
  });
  it("accetta alias comuni", () => {
    expect(parseRuolo("GK")).toBe("POR");
    expect(parseRuolo("ST")).toBe("ATT");
    expect(parseRuolo("mid")).toBe("CEN");
  });
  it("rifiuta ruoli sconosciuti", () => {
    expect(parseRuolo("ALA")).toBeNull();
  });
});

describe("parseRiga", () => {
  it("interpreta una riga valida (Nome, Ruolo, Età, OVR)", () => {
    expect(parseRiga("Mario Rossi, CEN, 24, 78")).toEqual({
      nome: "Mario Rossi",
      ruolo: "CEN",
      eta: 24,
      overall: 78,
    });
  });
  it("accetta ; e tab come separatori", () => {
    expect(parseRiga("A;POR;30;80")).toMatchObject({ ruolo: "POR" });
    expect(parseRiga("A\tATT\t19\t70")).toMatchObject({ eta: 19 });
  });
  it("segnala il numero di campi sbagliato", () => {
    expect(parseRiga("Mario, CEN, 24")).toMatch(/Attesi 4 campi/);
  });
  it("segnala nome mancante, ruolo, età e OVR non validi", () => {
    expect(parseRiga(", CEN, 24, 78")).toMatch(/Nome/);
    expect(parseRiga("A, ALA, 24, 78")).toMatch(/Ruolo/);
    expect(parseRiga("A, CEN, ventiquattro, 78")).toMatch(/Età/);
    expect(parseRiga("A, CEN, 8, 78")).toMatch(/Età/);
    expect(parseRiga("A, CEN, 24, 100")).toMatch(/OVR/);
    expect(parseRiga("A, CEN, 24, 7.5")).toMatch(/OVR/);
  });
});

describe("parseBulkRoster", () => {
  it("separa righe valide ed errori con numero di riga", () => {
    const testo = [
      "# portieri",
      "Marco Venturi, POR, 29, 82",
      "",
      "Riga rotta",
      "Luca Ferraris, DIF, 27, 81",
      "X, ZZZ, 20, 70",
    ].join("\n");
    const { giocatori, errori } = parseBulkRoster(testo);
    expect(giocatori.map((g) => g.nome)).toEqual(["Marco Venturi", "Luca Ferraris"]);
    expect(errori.map((e) => e.riga)).toEqual([4, 6]);
    expect(errori[0].contenuto).toBe("Riga rotta");
  });
  it("gestisce i fine riga Windows", () => {
    expect(parseBulkRoster("A, POR, 20, 60\r\nB, ATT, 21, 61\r\n").giocatori).toHaveLength(2);
  });
  it("testo vuoto → nessun giocatore e nessun errore", () => {
    expect(parseBulkRoster("  \n\n")).toEqual({ giocatori: [], errori: [] });
  });
});
