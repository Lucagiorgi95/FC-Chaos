import { beforeEach, describe, expect, it } from "vitest";
import { contieneTagGiocatore, poolEstraibile, probabilitaGravita } from "@/lib/chaos-engine";
import { MAX_DESCRIZIONE, MAX_TITOLO } from "@/lib/events-csv";
import { PACCHETTI, statoPacchetto } from "@/lib/packs";
import { isImprevisto, validaBackup } from "@/lib/validation";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import { TAGS } from "@/types";

const st = () => useChaosStore.getState();

describe("contenuto dei pacchetti", () => {
  it("id unici in tutti i pacchetti e mai in conflitto con gli esempi", () => {
    const ids = PACCHETTI.flatMap((p) => p.imprevisti.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
    const esempi = new Set(statoIniziale().imprevisti.map((i) => i.id));
    expect(ids.some((id) => esempi.has(id))).toBe(false);
    expect(new Set(PACCHETTI.map((p) => p.id)).size).toBe(PACCHETTI.length);
  });

  for (const p of PACCHETTI) {
    describe(p.nome, () => {
      it("imprevisti validi, marcati con il pacchetto e nei limiti del CSV", () => {
        for (const i of p.imprevisti) {
          expect(isImprevisto(i), i.id).toBe(true);
          expect(i.pacchetto).toBe(p.id);
          expect(i.titolo.length).toBeLessThanOrEqual(MAX_TITOLO);
          expect(i.descrizione.length).toBeLessThanOrEqual(MAX_DESCRIZIONE);
          const tag = [...i.descrizione.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
          expect(tag.every((t) => (TAGS as readonly string[]).includes(t)), i.id).toBe(true);
        }
      });

      it("catene interne al pacchetto, i seguiti sono 'solo seguito' e usano un giocatore", () => {
        const ids = new Set(p.imprevisti.map((i) => i.id));
        const conSeguito = p.imprevisti.filter((i) => i.seguito);
        expect(conSeguito.length).toBeGreaterThan(0);
        for (const i of conSeguito) {
          const target = p.imprevisti.find((x) => x.id === i.seguito!.imprevistoId);
          expect(ids.has(i.seguito!.imprevistoId)).toBe(true);
          expect(target?.soloSeguito).toBe(true);
          expect(contieneTagGiocatore(target!.descrizione)).toBe(true);
        }
      });

      it("contiene tutte le gravità tra gli estraibili", () => {
        const prob = probabilitaGravita(poolEstraibile(p.imprevisti, "Tutte"));
        expect(Object.values(prob).every((v) => v > 0)).toBe(true);
      });
    });
  }
});

describe("store: installazione", () => {
  const [pk] = PACCHETTI;

  beforeEach(() => {
    localStorage.clear();
    useChaosStore.setState(statoIniziale());
  });

  it("installa, è idempotente e completa un'installazione parziale", () => {
    const prima = st().imprevisti.length;
    expect(st().installaPacchetto(pk.id)).toBe(pk.imprevisti.length);
    expect(st().imprevisti).toHaveLength(prima + pk.imprevisti.length);
    expect(statoPacchetto(pk, st().imprevisti).stato).toBe("installato");
    expect(st().installaPacchetto(pk.id)).toBe(0);

    st().eliminaImprevisto(pk.imprevisti[0].id);
    expect(statoPacchetto(pk, st().imprevisti)).toMatchObject({ stato: "parziale", installati: pk.imprevisti.length - 1 });
    expect(st().installaPacchetto(pk.id)).toBe(1);
  });

  it("non sovrascrive le modifiche dell'utente", () => {
    st().installaPacchetto(pk.id);
    const id = pk.imprevisti[0].id;
    st().aggiornaImprevisto(id, { ...pk.imprevisti[0], titolo: "Mio titolo" });
    st().installaPacchetto(pk.id);
    expect(st().imprevisti.find((i) => i.id === id)?.titolo).toBe("Mio titolo");
  });

  it("pacchetto sconosciuto: nessun effetto", () => {
    expect(st().installaPacchetto("boh")).toBe(0);
    expect(st().disinstallaPacchetto("boh")).toBe(0);
  });

  it("la disinstallazione rimuove solo il pacchetto e le sue conseguenze in arrivo", () => {
    st().installaPacchetto(pk.id);
    const altri = PACCHETTI[1];
    st().installaPacchetto(altri.id);
    const conCatena = pk.imprevisti.find((i) => i.seguito)!;
    useChaosStore.setState((s) => ({
      carriere: s.carriere.map((c) => ({
        ...c,
        inArrivo: [{ id: "q", imprevistoId: conCatena.seguito!.imprevistoId, origineTitolo: "x", giocatori: [], creataIl: "" }],
      })),
    }));
    expect(st().disinstallaPacchetto(pk.id)).toBe(pk.imprevisti.length);
    expect(st().imprevisti.some((i) => i.pacchetto === pk.id)).toBe(false);
    expect(st().imprevisti.filter((i) => i.pacchetto === altri.id)).toHaveLength(altri.imprevisti.length);
    expect(st().imprevisti.some((i) => i.id === "seed-01")).toBe(true);
    expect(selezionaCarrieraAttiva(st()).inArrivo).toEqual([]);
  });

  it("i backup con imprevisti dei pacchetti restano validi", () => {
    st().installaPacchetto(pk.id);
    const e = validaBackup(JSON.parse(JSON.stringify(st().esportaStato())));
    expect(e.ok).toBe(true);
    if (e.ok) expect(e.dati.imprevisti.filter((i) => i.pacchetto === pk.id)).toHaveLength(pk.imprevisti.length);
  });
});
