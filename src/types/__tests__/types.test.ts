import { describe, expect, it } from "vitest";
import { CATEGORIE, GRAVITA, RUOLI, TAGS, TAG_GIOCATORE } from "@/types";

describe("costanti del dominio", () => {
  it("definisce i 4 ruoli", () => {
    expect(RUOLI).toEqual(["POR", "DIF", "CEN", "ATT"]);
  });

  it("definisce le 3 categorie", () => {
    expect(CATEGORIE).toHaveLength(3);
  });

  it("definisce le 3 gravità", () => {
    expect(GRAVITA).toEqual(["Bassa", "Media", "Catastrofica"]);
  });

  it("include tutti i tag, di cui 3 di tipo giocatore", () => {
    expect(TAGS).toEqual(["GIOCATORE", "TITOLARE", "GIOVANE", "CIFRA_M", "STIPENDIO", "PARTITE"]);
    expect(TAG_GIOCATORE).toHaveLength(3);
  });
});
