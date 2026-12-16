import { beforeEach, describe, expect, it } from "vitest";
import { act } from "@testing-library/react";
import { STORAGE_KEY, selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import { creaRng, risolviImprevisto } from "@/lib/chaos-engine";
import { estraiStipendio } from "@/lib/campionato";
import { parseBackup } from "@/lib/validation";
import { regoleCarriera } from "@/lib/societa";
import type { Imprevisto } from "@/types";

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());
const vincoliPresidente = () => attiva().storico.filter((v) => v.imprevistoId.startsWith("presidente:"));

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("sorteggio del presidente nello store", () => {
  it("assegna il presidente alla carriera attiva, nel suo campionato", () => {
    st().impostaCampionato("Serie C");
    const e = st().sorteggiaPresidente(() => 0.5);
    expect(e.ok).toBe(true);
    expect(attiva().societa).toEqual({
      active_president_id: "C-neu-01",
      league: "C",
      seasons_in_charge: 0,
      replaced_previous: false,
    });
  });

  it("il negativo aggiunge il vincolo di adeguamento stipendi nello storico", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    const [v] = vincoliPresidente();
    expect(v).toMatchObject({
      imprevistoId: "presidente:B-neg-01",
      titolo: "Stipendi bloccati dal presidente",
      categoria: "Società & Finanze",
      stato: "In Corso",
    });
    expect(v.testo).toMatch(/8\.000 € a settimana/);
  });

  it("neutro e positivo non aggiungono vincoli", () => {
    st().sorteggiaPresidente(() => 0.99);
    expect(vincoliPresidente()).toHaveLength(0);
  });

  it("quando il negativo lascia, il blocco decade e il suo vincolo è completato", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    expect(regoleCarriera(attiva()).tettoStipendio).toBe(8000);

    st().chiudiStagione({ posizione: 9, esito: "nessuno" });
    expect(st().sorteggiaPresidente(() => 0).ok).toBe(true);
    expect(attiva().societa?.active_president_id).toBe("B-neu-01");
    expect(vincoliPresidente().map((v) => v.stato)).toEqual(["Completato"]);
    expect(regoleCarriera(attiva()).tettoStipendio).toBe(15000);
  });

  it("un negativo che succede a un negativo chiude il vecchio vincolo e ne apre uno nuovo", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    st().chiudiStagione({ posizione: 1, esito: "promozione" });
    expect(st().sorteggiaPresidente(() => 0).ok).toBe(true);
    expect(vincoliPresidente().map((v) => [v.imprevistoId, v.stato])).toEqual([
      ["presidente:A-neg-01", "In Corso"],
      ["presidente:B-neg-01", "Completato"],
    ]);
  });

  it("un re-roll bloccato non cambia nulla e restituisce il motivo", () => {
    st().sorteggiaPresidente(() => 0.99);
    const prima = attiva();
    const e = st().sorteggiaPresidente();
    expect(e).toEqual({
      ok: false,
      errore: "Mancano ancora 3 stagioni di mandato (0 su 3). Serve una stagione chiusa entro il 4° posto.",
    });
    expect(attiva()).toBe(prima);
  });

  it("le carriere hanno presidenti indipendenti", () => {
    st().sorteggiaPresidente(() => 0);
    st().creaCarriera("Seconda");
    expect(attiva().societa).toBeUndefined();
  });
});

describe("stagioni e campionato", () => {
  it("chiudere la stagione con promozione aggiorna il campionato della carriera", () => {
    st().impostaCampionato("Serie C");
    st().sorteggiaPresidente(() => 0);
    const e = st().chiudiStagione({ posizione: 2, esito: "promozione" });
    expect(e).toEqual({ ok: true, dati: { campionato: "Serie B" } });
    expect(attiva().campionato).toBe("Serie B");
    expect(attiva().societa).toMatchObject({
      league: "C",
      seasons_in_charge: 1,
      last_position: 2,
      category_change: { direction: "promotion", seasons_since: 0 },
    });
  });

  it("cambiare campionato dalla pagina Regole registra il cambio di categoria", () => {
    st().sorteggiaPresidente(() => 0);
    st().impostaCampionato("Serie B");
    expect(attiva().societa?.category_change).toEqual({ direction: "relegation", seasons_since: 0 });
    st().impostaCampionato("Serie A");
    expect(attiva().societa?.category_change).toBeUndefined();
  });

  it("rifiuta un esito impossibile senza toccare i dati", () => {
    const prima = attiva();
    expect(st().chiudiStagione({ posizione: 1, esito: "promozione" }).ok).toBe(false);
    expect(attiva()).toBe(prima);
  });
});

describe("persistenza e backup della società", () => {
  it("presidente e stagioni di mandato restano salvati tra le sessioni", async () => {
    st().impostaCampionato("Serie D");
    st().sorteggiaPresidente(() => 0.5);
    st().chiudiStagione({ posizione: 3, esito: "nessuno" });
    const salvato = localStorage.getItem(STORAGE_KEY)!;
    expect(JSON.parse(salvato).state.carriere[0].societa).toMatchObject({
      active_president_id: "D-neu-01",
      seasons_in_charge: 1,
    });

    useChaosStore.setState(statoIniziale());
    expect(attiva().societa).toBeUndefined();
    localStorage.setItem(STORAGE_KEY, salvato);
    await act(async () => {
      await useChaosStore.persist.rehydrate();
    });
    expect(attiva().societa).toMatchObject({ active_president_id: "D-neu-01", league: "D", seasons_in_charge: 1, last_position: 3 });
  });

  it("export e import conservano la società", () => {
    st().sorteggiaPresidente(() => 0);
    const backup = JSON.stringify(st().esportaStato());
    st().reset();
    expect(st().importaStato(JSON.parse(backup))).toEqual({ ok: true });
    expect(attiva().societa?.active_president_id).toBe("A-neg-01");
  });

  it("un backup con lo stato della società non valido viene rifiutato", () => {
    const b = st().esportaStato();
    const rotto = {
      ...b,
      carriere: [{ ...b.carriere[0], societa: { active_president_id: "A-neg-01", league: "Z", seasons_in_charge: -1 } }],
    };
    const e = parseBackup(JSON.stringify(rotto));
    expect(e.ok).toBe(false);
  });

  it("i backup creati prima della società restano validi", () => {
    const b = st().esportaStato();
    expect(b.carriere[0].societa).toBeUndefined();
    expect(parseBackup(JSON.stringify(b)).ok).toBe(true);
  });
});

describe("{STIPENDIO} rispetta il blocco del presidente", () => {
  const imp: Imprevisto = {
    id: "x",
    titolo: "Taglio",
    descrizione: "Nessuno sopra {STIPENDIO}",
    categoria: "Società & Finanze",
    gravita: "Media",
  };
  const valore = (testo: string) => Number(testo.replace(/\D/g, ""));

  it("la cifra non supera mai il tetto effettivo", () => {
    const rng = creaRng(9);
    for (let i = 0; i < 300; i++) {
      expect(estraiStipendio("Serie A", rng, 60000)).toBeLessThanOrEqual(60000);
      expect(estraiStipendio("Serie B", rng, 8000)).toBeLessThanOrEqual(8000);
    }
    expect(estraiStipendio("Serie B", () => 0.99999, 8000)).toBe(8000);
    // Blocco sotto la fascia del campionato: si usa il blocco.
    expect(estraiStipendio("Serie B", () => 0.5, 4000)).toBe(4000);
    // Nessun blocco: fascia piena.
    expect(estraiStipendio("Serie B", () => 0.99999, null)).toBe(15000);
  });

  it("il generatore usa il tetto della carriera", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    const tetto = regoleCarriera(attiva()).tettoStipendio;
    const r = risolviImprevisto(imp, [], () => 0.99999, [], "Serie B", tetto);
    expect(valore(r.testo)).toBe(8000);
  });
});
