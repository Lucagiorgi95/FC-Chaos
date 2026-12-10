import { describe, expect, it } from "vitest";
import { campionatoDi, fasciaStelle, stelleAmmesse } from "@/lib/staff";
import { isCarriera } from "@/lib/validation";
import { carrieraDefault } from "@/lib/seed";

describe("regole staff", () => {
  it("assegna le fasce di stelle per campionato", () => {
    expect(fasciaStelle("Serie A")).toEqual({ min: 4, max: 5 });
    expect(fasciaStelle("Serie B")).toEqual({ min: 3, max: 4 });
    expect(fasciaStelle("Serie C")).toEqual({ min: 2, max: 3 });
    expect(fasciaStelle("Serie D")).toEqual({ min: 1, max: 2 });
  });

  it("verifica se le stelle sono ammesse", () => {
    expect(stelleAmmesse("Serie A", 5)).toBe(true);
    expect(stelleAmmesse("Serie A", 3)).toBe(false);
    expect(stelleAmmesse("Serie D", 1)).toBe(true);
    expect(stelleAmmesse("Serie D", 3)).toBe(false);
  });

  it("le carriere senza campionato valgono Serie A", () => {
    expect(campionatoDi({})).toBe("Serie A");
    expect(campionatoDi({ campionato: "Serie C" })).toBe("Serie C");
  });

  it("valida il campionato nei backup", () => {
    const c = carrieraDefault();
    expect(isCarriera(c)).toBe(true);
    expect(isCarriera({ ...c, campionato: "Serie B" })).toBe(true);
    expect(isCarriera({ ...c, campionato: "Premier League" })).toBe(false);
  });
});
