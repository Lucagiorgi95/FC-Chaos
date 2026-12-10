import { describe, expect, it } from "vitest";
import {
  estraiCifra,
  estraiStipendio,
  FASCIA_CIFRA,
  FASCIA_STIPENDIO,
  formattaCifra,
  formattaStipendio,
  STIPENDIO_MAX,
} from "@/lib/campionato";
import { creaRng, risolviImprevisto } from "@/lib/chaos-engine";
import { CAMPIONATI, type Imprevisto } from "@/types";

const imp = (descrizione: string): Imprevisto => ({
  id: "x",
  titolo: "Taglio del monte ingaggi",
  descrizione,
  categoria: "Società & Finanze",
  gravita: "Media",
});

describe("tetto stipendi", () => {
  it("Serie A senza limite, poi tetti decrescenti", () => {
    expect(STIPENDIO_MAX["Serie A"]).toBeNull();
    expect(STIPENDIO_MAX["Serie B"]).toBe(15000);
    expect(STIPENDIO_MAX["Serie C"]).toBe(5000);
    expect(STIPENDIO_MAX["Serie D"]).toBe(1500);
    expect(STIPENDIO_MAX["Serie B"]!).toBeGreaterThan(STIPENDIO_MAX["Serie C"]!);
    expect(STIPENDIO_MAX["Serie D"]!).toBeLessThan(STIPENDIO_MAX["Serie C"]!);
  });

  it("gli stipendi estratti non superano mai il tetto del campionato", () => {
    for (const c of CAMPIONATI) {
      const rng = creaRng(7);
      const tetto = STIPENDIO_MAX[c] ?? Infinity;
      for (let i = 0; i < 300; i++) {
        const s = estraiStipendio(c, rng);
        expect(s).toBeGreaterThanOrEqual(FASCIA_STIPENDIO[c].min);
        expect(s).toBeLessThanOrEqual(Math.min(tetto, FASCIA_STIPENDIO[c].max));
      }
      expect(estraiStipendio(c, () => 0.99999)).toBeLessThanOrEqual(tetto);
    }
  });
});

describe("cifre calibrate sul campionato", () => {
  it("le fasce scendono con l'importanza del campionato", () => {
    for (let i = 1; i < CAMPIONATI.length; i++) {
      expect(FASCIA_CIFRA[CAMPIONATI[i]].max).toBeLessThan(FASCIA_CIFRA[CAMPIONATI[i - 1]].max);
    }
  });

  it("estrae multipli tondi dentro la fascia, estremi compresi", () => {
    for (const c of CAMPIONATI) {
      const f = FASCIA_CIFRA[c];
      expect(estraiCifra(c, () => 0)).toBe(f.min);
      expect(estraiCifra(c, () => 0.99999)).toBe(f.max);
      expect((estraiCifra(c, creaRng(3)) - f.min) % f.passo).toBe(0);
    }
  });

  it("formatta cifre e stipendi", () => {
    expect(formattaCifra(12_000_000)).toBe("12M €");
    expect(formattaCifra(1_500_000)).toBe("1,5M €");
    expect(formattaCifra(350_000)).toBe("350K €");
    expect(formattaCifra(10_000)).toBe("10K €");
    expect(formattaStipendio(1_500)).toBe("1.500 € a settimana");
    expect(formattaStipendio(150_000)).toBe("150.000 € a settimana");
    expect(formattaStipendio(500)).toBe("500 € a settimana");
  });

  it("un taglio del monte ingaggi in Serie D resta sotto i 100K e sotto il tetto stipendi", () => {
    const r = risolviImprevisto(
      imp("Il CdA taglia {CIFRA_M} dal monte ingaggi e nessun nuovo contratto oltre {STIPENDIO}."),
      [],
      creaRng(5),
      [],
      "Serie D",
    );
    const [cifra, stipendio] = r.segmenti.filter((s) => s.tipo === "tag").map((s) => s.valore);
    expect(cifra).toMatch(/^\d+K €$/);
    const n = Number(stipendio.replace(/\D/g, ""));
    expect(n).toBeLessThanOrEqual(1500);
    expect(stipendio).toMatch(/ € a settimana$/);
  });

  it("senza campionato le cifre restano quelle di Serie A", () => {
    const r = risolviImprevisto(imp("{CIFRA_M}"), [], creaRng(1));
    expect(r.testo).toMatch(/^\d+M €$/);
  });
});
