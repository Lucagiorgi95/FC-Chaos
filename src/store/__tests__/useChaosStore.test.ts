import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  STORAGE_KEY,
  selezionaCarrieraAttiva,
  statoIniziale,
  useChaosStore,
  useHasHydrated,
} from "@/store/useChaosStore";
import { risolviImprevisto, creaRng } from "@/lib/chaos-engine";
import { CARRIERA_DEFAULT_ID, IMPREVISTI_DEFAULT } from "@/lib/seed";
import { parseBackup } from "@/lib/validation";

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("seed iniziale", () => {
  it("contiene 12 imprevisti distribuiti su tutte le gravità e categorie", () => {
    const { imprevisti } = st();
    expect(imprevisti).toHaveLength(12);
    const grav = new Set(imprevisti.map((i) => i.gravita));
    const cat = new Set(imprevisti.map((i) => i.categoria));
    expect(grav).toEqual(new Set(["Bassa", "Media", "Catastrofica"]));
    expect(cat.size).toBe(3);
    expect(imprevisti.filter((i) => i.gravita === "Bassa").length).toBeGreaterThan(
      imprevisti.filter((i) => i.gravita === "Catastrofica").length,
    );
  });

  it("ogni tag giocatore e {CIFRA_M} sono usati almeno una volta negli esempi", () => {
    const testo = IMPREVISTI_DEFAULT.map((i) => i.descrizione).join(" ");
    for (const t of ["{GIOCATORE}", "{TITOLARE}", "{GIOVANE}", "{CIFRA_M}"]) {
      expect(testo).toContain(t);
    }
  });

  it("ha una carriera di default attiva con rosa demo", () => {
    expect(st().carriere).toHaveLength(1);
    expect(st().carrieraAttivaId).toBe(CARRIERA_DEFAULT_ID);
    expect(attiva().rosa.length).toBeGreaterThanOrEqual(11);
  });
});

describe("multi-carriera", () => {
  it("crea una carriera vuota e la rende attiva", () => {
    const id = st().creaCarriera("  Juve 2030  ");
    expect(st().carrieraAttivaId).toBe(id);
    expect(attiva().nome).toBe("Juve 2030");
    expect(attiva().rosa).toEqual([]);
    expect(attiva().storico).toEqual([]);
  });

  it("parte dal campionato scelto, senza presidente", () => {
    st().creaCarriera("Dal basso", "Serie D");
    expect(attiva().campionato).toBe("Serie D");
    expect(attiva().societa).toBeUndefined();
    const esito = st().sorteggiaPresidente(() => 0);
    expect(esito.ok && esito.dati.presidente.league).toBe("D");
  });

  it("usa un nome di default se vuoto", () => {
    st().creaCarriera("   ");
    expect(attiva().nome).toBe("Nuova carriera");
  });

  it("rinomina ignorando nomi vuoti", () => {
    st().rinominaCarriera(CARRIERA_DEFAULT_ID, "Rinominata");
    expect(attiva().nome).toBe("Rinominata");
    st().rinominaCarriera(CARRIERA_DEFAULT_ID, "  ");
    expect(attiva().nome).toBe("Rinominata");
  });

  it("isola rosa e storico tra carriere, condividendo il catalogo", () => {
    st().aggiungiGiocatore({ nome: "Solo Default", ruolo: "ATT", overall: 70, eta: 20 });
    const nDefault = attiva().rosa.length;
    const id2 = st().creaCarriera("Seconda");
    st().aggiungiGiocatore({ nome: "Solo Seconda", ruolo: "DIF", overall: 60, eta: 30 });
    st().aggiungiImprevisto({ titolo: "Condiviso", descrizione: "x", categoria: "Partita & Spogliatoio", gravita: "Bassa" });
    expect(attiva().rosa.map((g) => g.nome)).toEqual(["Solo Seconda"]);

    st().selezionaCarriera(CARRIERA_DEFAULT_ID);
    expect(attiva().rosa).toHaveLength(nDefault);
    expect(attiva().rosa.some((g) => g.nome === "Solo Seconda")).toBe(false);
    expect(st().imprevisti.some((i) => i.titolo === "Condiviso")).toBe(true);
    expect(st().carriere.find((c) => c.id === id2)?.rosa).toHaveLength(1);
  });

  it("selezionare un id inesistente non cambia nulla", () => {
    st().selezionaCarriera("nope");
    expect(st().carrieraAttivaId).toBe(CARRIERA_DEFAULT_ID);
  });

  it("elimina una carriera e sposta l'attiva sulla prima rimasta", () => {
    const id2 = st().creaCarriera("Seconda");
    expect(st().eliminaCarriera(id2)).toBe(true);
    expect(st().carriere).toHaveLength(1);
    expect(st().carrieraAttivaId).toBe(CARRIERA_DEFAULT_ID);
  });

  it("non elimina l'ultima carriera", () => {
    expect(st().eliminaCarriera(CARRIERA_DEFAULT_ID)).toBe(false);
    expect(st().carriere).toHaveLength(1);
  });
});

describe("CRUD rosa", () => {
  beforeEach(() => {
    st().creaCarriera("Test");
  });

  it("aggiunge un giocatore normalizzando nome, overall ed età", () => {
    const g = st().aggiungiGiocatore({ nome: "  Mario Rossi ", ruolo: "CEN", overall: 120, eta: 3 });
    expect(g).toMatchObject({ nome: "Mario Rossi", overall: 99, eta: 14, disponibile: true });
    expect(g.id).toBeTruthy();
    expect(attiva().rosa).toEqual([g]);
  });

  it("aggiunge in blocco", () => {
    const n = st().aggiungiGiocatori([
      { nome: "A", ruolo: "POR", overall: 70, eta: 25 },
      { nome: "B", ruolo: "ATT", overall: 80, eta: 19 },
    ]);
    expect(n).toHaveLength(2);
    expect(new Set(n.map((g) => g.id)).size).toBe(2);
    expect(attiva().rosa).toHaveLength(2);
  });

  it("aggiorna, alterna disponibilità ed elimina", () => {
    const g = st().aggiungiGiocatore({ nome: "A", ruolo: "POR", overall: 70, eta: 25 });
    st().aggiornaGiocatore(g.id, { overall: 0, nome: "B" });
    expect(attiva().rosa[0]).toMatchObject({ id: g.id, nome: "B", overall: 1 });
    st().toggleDisponibile(g.id);
    expect(attiva().rosa[0].disponibile).toBe(false);
    st().eliminaGiocatore(g.id);
    expect(attiva().rosa).toEqual([]);
  });

  it("svuota la rosa", () => {
    st().aggiungiGiocatore({ nome: "A", ruolo: "POR", overall: 70, eta: 25 });
    st().svuotaRosa();
    expect(attiva().rosa).toEqual([]);
  });
});

describe("CRUD imprevisti", () => {
  it("aggiunge, aggiorna ed elimina", () => {
    const i = st().aggiungiImprevisto({
      titolo: " Nuovo ",
      descrizione: " {GIOCATORE} out ",
      categoria: "Calciomercato",
      gravita: "Media",
    });
    expect(i).toMatchObject({ titolo: "Nuovo", descrizione: "{GIOCATORE} out" });
    expect(st().imprevisti).toHaveLength(13);
    st().aggiornaImprevisto(i.id, { gravita: "Catastrofica" });
    expect(st().imprevisti.find((x) => x.id === i.id)?.gravita).toBe("Catastrofica");
    st().eliminaImprevisto(i.id);
    expect(st().imprevisti).toHaveLength(12);
  });

  it("ripristina solo gli esempi mancanti", () => {
    expect(st().ripristinaImprevistiDefault()).toBe(0);
    st().eliminaImprevisto("seed-01");
    st().eliminaImprevisto("seed-02");
    expect(st().ripristinaImprevistiDefault()).toBe(2);
    expect(st().imprevisti).toHaveLength(12);
  });
});

describe("storico & vincoli", () => {
  it("accetta un imprevisto risolto come vincolo In Corso nella carriera attiva", () => {
    const r = risolviImprevisto(st().imprevisti[0], attiva().rosa, creaRng(1));
    const v = st().accettaImprevisto(r);
    expect(v).toMatchObject({ imprevistoId: r.imprevisto.id, testo: r.testo, stato: "In Corso" });
    expect(attiva().storico[0]).toEqual(v);
  });

  it("le voci più recenti stanno in cima", () => {
    const [a, b] = st().imprevisti;
    st().accettaImprevisto(risolviImprevisto(a, attiva().rosa, creaRng(1)));
    st().accettaImprevisto(risolviImprevisto(b, attiva().rosa, creaRng(1)));
    expect(attiva().storico.map((v) => v.imprevistoId)).toEqual([b.id, a.id]);
  });

  it("alterna lo stato ed elimina", () => {
    const v = st().accettaImprevisto(risolviImprevisto(st().imprevisti[0], attiva().rosa, creaRng(1)));
    st().toggleStatoVincolo(v.id);
    expect(attiva().storico[0].stato).toBe("Completato");
    st().toggleStatoVincolo(v.id);
    expect(attiva().storico[0].stato).toBe("In Corso");
    st().eliminaVoceStorico(v.id);
    expect(attiva().storico).toEqual([]);
  });

  it("lo storico è isolato per carriera", () => {
    st().accettaImprevisto(risolviImprevisto(st().imprevisti[0], attiva().rosa, creaRng(1)));
    st().creaCarriera("Altra");
    expect(attiva().storico).toEqual([]);
  });
});

describe("export / import JSON", () => {
  it("l'export è un backup valido e reimportabile (round-trip)", () => {
    st().creaCarriera("Seconda");
    st().aggiungiGiocatore({ nome: "X", ruolo: "ATT", overall: 77, eta: 21 });
    const backup = st().esportaStato();
    const json = JSON.stringify(backup);
    expect(parseBackup(json).ok).toBe(true);

    st().reset();
    expect(st().carriere).toHaveLength(1);

    expect(st().importaStato(JSON.parse(json))).toEqual({ ok: true });
    expect(st().carriere).toHaveLength(2);
    expect(attiva().nome).toBe("Seconda");
    expect(attiva().rosa[0].nome).toBe("X");
  });

  it("rifiuta backup non validi lasciando lo stato intatto", () => {
    const prima = st().carriere;
    const esito = st().importaStato({ app: "altro" });
    expect(esito.ok).toBe(false);
    expect(st().carriere).toBe(prima);
    expect(st().importaStato({ ...st().esportaStato(), imprevisti: [{ id: "x" }] }).ok).toBe(false);
    expect(st().importaStato({ ...st().esportaStato(), carriere: [] }).ok).toBe(false);
  });

  it("corregge un carrieraAttivaId inesistente", () => {
    const b = { ...st().esportaStato(), carrieraAttivaId: "fantasma" };
    expect(st().importaStato(b).ok).toBe(true);
    expect(st().carrieraAttivaId).toBe(CARRIERA_DEFAULT_ID);
  });

  it("parseBackup segnala JSON malformato", () => {
    expect(parseBackup("{non json")).toEqual({ ok: false, errore: "Il file non è un JSON valido." });
  });
});

describe("persistenza", () => {
  it("salva in LocalStorage solo i dati (non le azioni)", () => {
    st().rinominaCarriera(CARRIERA_DEFAULT_ID, "Persistita");
    const salvato = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(salvato.state.carriere[0].nome).toBe("Persistita");
    expect(Object.keys(salvato.state).sort()).toEqual(["carrieraAttivaId", "carriere", "imprevisti"]);
  });

  it("reidrata dallo storage e segnala l'idratazione", async () => {
    st().rinominaCarriera(CARRIERA_DEFAULT_ID, "Dal disco");
    const salvato = localStorage.getItem(STORAGE_KEY)!;
    useChaosStore.setState(statoIniziale());
    localStorage.setItem(STORAGE_KEY, salvato);

    const { result } = renderHook(() => useHasHydrated());
    await act(async () => {
      await useChaosStore.persist.rehydrate();
    });
    expect(result.current).toBe(true);
    expect(attiva().nome).toBe("Dal disco");
  });
});
