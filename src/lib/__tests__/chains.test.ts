import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  creaRng,
  estraiImprevisto,
  giocatoriDaSegmenti,
  poolEstraibile,
  risolviImprevisto,
  tiraSeguito,
} from "@/lib/chaos-engine";
import { collegaSeguiti, imprevistiToCsv, parseCsvImprevisti } from "@/lib/events-csv";
import { pulisciCatene, validaBackup } from "@/lib/validation";
import { STORAGE_KEY, selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import type { Giocatore, Imprevisto } from "@/types";

const rosa: Giocatore[] = [
  { id: "a", nome: "Alfa", ruolo: "ATT", overall: 85, eta: 26, disponibile: true },
  { id: "b", nome: "Beta", ruolo: "CEN", overall: 80, eta: 19, disponibile: true },
  { id: "c", nome: "Gamma", ruolo: "DIF", overall: 75, eta: 30, disponibile: true },
];

const offerta: Imprevisto = {
  id: "offerta",
  titolo: "Offerta per il titolare",
  descrizione: "Un club offre {CIFRA_M} per {TITOLARE}.",
  categoria: "Calciomercato",
  gravita: "Media",
  seguito: { imprevistoId: "cessione", attivazione: "accettazione", probabilita: 100 },
};
const cessione: Imprevisto = {
  id: "cessione",
  titolo: "Chiede la cessione",
  descrizione: "{GIOCATORE} vuole andare via: vendilo entro la prossima finestra.",
  categoria: "Calciomercato",
  gravita: "Catastrofica",
  soloSeguito: true,
};
const lite: Imprevisto = {
  id: "lite",
  titolo: "Lite",
  descrizione: "{GIOCATORE} litiga con {GIOCATORE}.",
  categoria: "Partita & Spogliatoio",
  gravita: "Bassa",
  seguito: { imprevistoId: "cessione", attivazione: "completamento", probabilita: 100 },
};

describe("motore: catene", () => {
  it("gli imprevisti 'solo seguito' non vengono mai estratti a caso", () => {
    expect(poolEstraibile([offerta, cessione], "Tutte").map((i) => i.id)).toEqual(["offerta"]);
    const rng = creaRng(1);
    for (let i = 0; i < 300; i++) expect(estraiImprevisto([offerta, cessione], "Tutte", rng)?.id).toBe("offerta");
    expect(estraiImprevisto([cessione], "Tutte")).toBeNull();
  });

  it("estrae i giocatori risolti nell'ordine del testo", () => {
    const r = risolviImprevisto(lite, rosa, creaRng(3));
    const g = giocatoriDaSegmenti(r.segmenti);
    expect(g).toHaveLength(2);
    expect(g.every((x) => x.tag === "GIOCATORE")).toBe(true);
  });

  it("il seguito eredita i giocatori (prima stesso tag, poi qualsiasi)", () => {
    // {TITOLARE} ereditato da un {GIOCATORE}: il tag è diverso ma il giocatore resta.
    const r = risolviImprevisto(cessione, rosa, creaRng(9), [{ tag: "TITOLARE", giocatoreId: "c" }]);
    expect(r.testo).toMatch(/^Gamma vuole andare via/);
    for (let s = 0; s < 50; s++) {
      const r2 = risolviImprevisto(lite, rosa, creaRng(s), [
        { tag: "GIOCATORE", giocatoreId: "b" },
        { tag: "GIOCATORE", giocatoreId: "a" },
      ]);
      expect(r2.testo).toBe("Beta litiga con Alfa.");
    }
  });

  it("se il giocatore ereditato non è più in rosa ne estrae un altro", () => {
    const r = risolviImprevisto(cessione, rosa, creaRng(2), [{ tag: "GIOCATORE", giocatoreId: "venduto" }]);
    const seg = r.segmenti[0];
    expect(seg.tipo === "tag" && ["a", "b", "c"].includes(seg.giocatoreId!)).toBe(true);
  });

  it("tiraSeguito rispetta attivazione, probabilità e riferimenti mancanti", () => {
    const cat = [offerta, cessione, lite];
    expect(tiraSeguito(offerta, "accettazione", cat)?.id).toBe("cessione");
    expect(tiraSeguito(offerta, "completamento", cat)).toBeNull();
    expect(tiraSeguito(cessione, "accettazione", cat)).toBeNull();
    expect(tiraSeguito(offerta, "accettazione", [offerta])).toBeNull();

    const meta = { seguito: { imprevistoId: "cessione", attivazione: "accettazione" as const, probabilita: 30 } };
    const rng = creaRng(42);
    let n = 0;
    for (let i = 0; i < 1000; i++) if (tiraSeguito(meta, "accettazione", cat, rng)) n++;
    expect(n).toBeGreaterThan(255);
    expect(n).toBeLessThan(345);
  });
});

describe("validazione: compatibilità e pulizia", () => {
  it("accetta backup creati prima delle catene (senza inArrivo)", () => {
    const vecchio = {
      app: "fc-chaos",
      versione: 1,
      carriere: [{ id: "c1", nome: "Vecchia", rosa: [], storico: [], creataIl: "2026-01-01" }],
      carrieraAttivaId: "c1",
      imprevisti: [offerta, cessione],
    };
    const e = validaBackup(vecchio);
    expect(e.ok).toBe(true);
    if (e.ok) expect(e.dati.carriere[0].inArrivo).toEqual([]);
  });

  it("converte le vecchie categorie Pre-Partita e Spogliatoio & Infortuni", () => {
    const e = validaBackup({
      app: "fc-chaos",
      versione: 1,
      carriere: [
        {
          id: "c1",
          nome: "C",
          rosa: [],
          storico: [
            { id: "s1", imprevistoId: "x", titolo: "T", testo: "t", categoria: "Pre-Partita", gravita: "Bassa", stato: "In Corso", accettatoIl: "" },
          ],
          inArrivo: [],
          creataIl: "",
        },
      ],
      carrieraAttivaId: "c1",
      imprevisti: [
        { ...offerta, categoria: "Pre-Partita" },
        { ...cessione, categoria: "Spogliatoio & Infortuni" },
      ],
    });
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.dati.imprevisti.map((i) => i.categoria)).toEqual(["Partita & Spogliatoio", "Partita & Spogliatoio"]);
    expect(e.dati.carriere[0].storico[0].categoria).toBe("Partita & Spogliatoio");
  });

  it("rifiuta seguiti malformati", () => {
    const rotto = { ...offerta, seguito: { imprevistoId: "x", attivazione: "mai", probabilita: 500 } };
    const e = validaBackup({
      app: "fc-chaos",
      versione: 1,
      carriere: [{ id: "c1", nome: "C", rosa: [], storico: [], inArrivo: [], creataIl: "" }],
      carrieraAttivaId: "c1",
      imprevisti: [rotto],
    });
    expect(e.ok).toBe(false);
  });

  it("pulisciCatene toglie i seguiti verso imprevisti inesistenti e le conseguenze orfane", () => {
    const carriera = {
      ...statoIniziale().carriere[0],
      inArrivo: [{ id: "q", imprevistoId: "cessione", origineTitolo: "x", giocatori: [], creataIl: "" }],
    };
    const r = pulisciCatene([offerta], [carriera]);
    expect(r.imprevisti[0].seguito).toBeUndefined();
    expect(r.carriere[0].inArrivo).toEqual([]);
  });
});

describe("CSV: colonne delle catene", () => {
  const csv = [
    "titolo;descrizione;categoria;gravita;seguito;attivazione;probabilita;solo_seguito",
    "Offerta;Offerta per {TITOLARE};Mercato;Media;Cessione;accettato;60%;",
    "Cessione;{GIOCATORE} vuole andare via;Mercato;Catastrofica;;;;sì",
    "Orfano;Testo;Mercato;Bassa;Inesistente;;;",
    "Prob errata;Testo;Mercato;Bassa;Cessione;completamento;0;",
  ].join("\n");

  it("legge seguito per titolo, attivazione, probabilità e solo_seguito", () => {
    const r = parseCsvImprevisti(csv);
    expect(r.imprevisti.map((i) => i.titolo)).toEqual(["Offerta", "Cessione", "Orfano"]);
    expect(r.imprevisti[0].rifSeguito).toEqual({ titolo: "Cessione", attivazione: "accettazione", probabilita: 60 });
    expect(r.imprevisti[1].soloSeguito).toBe(true);
    expect(r.imprevisti[2].rifSeguito).toBeUndefined();
    expect(r.avvisi.some((a) => a.riga === 4 && /non trovato/.test(a.messaggio))).toBe(true);
    expect(r.errori.map((e) => e.riga)).toEqual([5]);
  });

  it("collega i seguiti agli id (file prima, poi catalogo)", () => {
    let n = 0;
    const out = collegaSeguiti(parseCsvImprevisti(csv).imprevisti, [], () => `id${n++}`);
    expect(out[0].seguito).toEqual({ imprevistoId: "id1", attivazione: "accettazione", probabilita: 60 });
    expect(out[1]).toMatchObject({ id: "id1", soloSeguito: true });
    expect(out[1].seguito).toBeUndefined();

    const soloRiferimento = parseCsvImprevisti(
      "titolo,descrizione,categoria,gravita,seguito\nNuovo,Testo,Mercato,Bassa,Chiede la cessione\n",
      [cessione],
    );
    expect(collegaSeguiti(soloRiferimento.imprevisti, [cessione])[0].seguito?.imprevistoId).toBe("cessione");
  });

  it("export → import conserva le catene", () => {
    const testo = imprevistiToCsv([offerta, cessione, lite]);
    expect(testo.split("\r\n")[0]).toBe("titolo,descrizione,categoria,gravita,seguito,attivazione,probabilita,solo_seguito");
    const righe = parseCsvImprevisti(testo).imprevisti;
    const ricostruiti = collegaSeguiti(righe, []);
    const perTitolo = new Map(ricostruiti.map((i) => [i.titolo, i]));
    expect(perTitolo.get("Offerta per il titolare")?.seguito?.imprevistoId).toBe(perTitolo.get("Chiede la cessione")?.id);
    expect(perTitolo.get("Lite")?.seguito).toMatchObject({ attivazione: "completamento", probabilita: 100 });
    expect(perTitolo.get("Chiede la cessione")?.soloSeguito).toBe(true);
  });
});

describe("store: catene", () => {
  const st = () => useChaosStore.getState();
  const attiva = () => selezionaCarrieraAttiva(st());

  beforeEach(() => {
    localStorage.clear();
    useChaosStore.setState({ ...statoIniziale(), imprevisti: [offerta, cessione, lite] });
    st().creaCarriera("Test");
    st().aggiungiGiocatori(rosa.map(({ nome, ruolo, overall, eta }) => ({ nome, ruolo, overall, eta })));
  });
  afterEach(() => vi.restoreAllMocks());

  it("all'accettazione mette in coda il seguito con i giocatori del vincolo", () => {
    const r = risolviImprevisto(offerta, attiva().rosa, creaRng(1));
    const voce = st().accettaImprevisto(r);
    expect(voce.giocatori).toHaveLength(1);
    expect(voce.seguitoValutato).toBe(true);
    const coda = attiva().inArrivo;
    expect(coda).toHaveLength(1);
    expect(coda[0]).toMatchObject({ imprevistoId: "cessione", origineTitolo: offerta.titolo, giocatori: voce.giocatori });
  });

  it("accettare la conseguenza la toglie dalla coda e la marca nello storico", () => {
    st().accettaImprevisto(risolviImprevisto(offerta, attiva().rosa, creaRng(1)));
    const c = attiva().inArrivo[0];
    const r = { ...risolviImprevisto(cessione, attiva().rosa, creaRng(2), c.giocatori), origine: { conseguenzaId: c.id, titolo: c.origineTitolo } };
    const voce = st().accettaImprevisto(r);
    expect(attiva().inArrivo).toEqual([]);
    expect(voce.conseguenzaDi).toBe(offerta.titolo);
    // Stesso giocatore della catena, registrato con il tag del seguito.
    expect(voce.giocatori?.map((g) => g.giocatoreId)).toEqual(c.giocatori.map((g) => g.giocatoreId));
  });

  it("scartaConseguenza la rimuove senza toccare lo storico", () => {
    st().accettaImprevisto(risolviImprevisto(offerta, attiva().rosa, creaRng(1)));
    st().scartaConseguenza(attiva().inArrivo[0].id);
    expect(attiva().inArrivo).toEqual([]);
    expect(attiva().storico).toHaveLength(1);
  });

  it("al primo completamento tira il dado una sola volta", () => {
    const voce = st().accettaImprevisto(risolviImprevisto(lite, attiva().rosa, creaRng(1)));
    expect(attiva().inArrivo).toEqual([]);
    const nuova = st().toggleStatoVincolo(voce.id);
    expect(nuova?.imprevistoId).toBe("cessione");
    expect(attiva().inArrivo).toHaveLength(1);
    // In Corso → Completato di nuovo: nessun secondo tiro.
    expect(st().toggleStatoVincolo(voce.id)).toBeNull();
    expect(st().toggleStatoVincolo(voce.id)).toBeNull();
    expect(attiva().inArrivo).toHaveLength(1);
  });

  it("con probabilità non raggiunta la catena non scatta", () => {
    useChaosStore.setState({
      imprevisti: [{ ...offerta, seguito: { ...offerta.seguito!, probabilita: 10 } }, cessione],
    });
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    st().accettaImprevisto(risolviImprevisto(offerta, attiva().rosa, creaRng(1)));
    expect(attiva().inArrivo).toEqual([]);
  });

  it("eliminare l'imprevisto di destinazione pulisce seguiti e coda", () => {
    st().accettaImprevisto(risolviImprevisto(offerta, attiva().rosa, creaRng(1)));
    st().eliminaImprevisto("cessione");
    expect(st().imprevisti.find((i) => i.id === "offerta")?.seguito).toBeUndefined();
    expect(attiva().inArrivo).toEqual([]);
  });

  it("migra dalla versione 3: titoli salvati con i tag e imprevisti di più partite", async () => {
    const v3 = statoIniziale();
    const [g] = v3.carriere[0].rosa;
    const voce = {
      id: "s1",
      imprevistoId: "x",
      testo: "testo",
      categoria: "Calciomercato",
      gravita: "Media",
      stato: "In Corso",
      accettatoIl: "",
    };
    const storico = [
      { ...voce, titolo: "Assalto finale per {TITOLARE}", giocatori: [{ tag: "TITOLARE", giocatoreId: g.id }] },
      { ...voce, id: "s2", titolo: "Offerta per {GIOVANE}" },
    ];
    const crociato = {
      id: "pk-neopromossa-11",
      titolo: "Crociato rotto",
      descrizione: "{TITOLARE} si rompe il crociato in allenamento: è indisponibile fino alla prossima finestra di mercato.",
      categoria: "Partita & Spogliatoio",
      gravita: "Catastrofica",
      pacchetto: "neopromossa",
    };
    const modificato = { ...crociato, id: "pk-neopromossa-03", descrizione: "Testo mio" };
    const stato = { ...v3, carriere: [{ ...v3.carriere[0], storico }], imprevisti: [crociato, modificato] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: stato, version: 3 }));
    await useChaosStore.persist.rehydrate();
    expect(attiva().storico.map((v) => v.titolo)).toEqual([`Assalto finale per ${g.nome}`, "Offerta per un giovane"]);
    expect(st().imprevisti[0].descrizione).toContain("per la prossima partita");
    expect(st().imprevisti[1]).toEqual(modificato);
  });

  it("migra i dati salvati con la versione 1 (senza inArrivo)", async () => {
    const v1 = statoIniziale();
    const senzaCoda = v1.carriere.map(({ inArrivo: _x, ...c }) => {
      void _x;
      return c;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { ...v1, carriere: senzaCoda }, version: 1 }));
    await useChaosStore.persist.rehydrate();
    expect(attiva().inArrivo).toEqual([]);
  });
});
