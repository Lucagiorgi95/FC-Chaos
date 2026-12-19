import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { nuovoId } from "@/lib/ids";
import { carrieraDefault, imprevistiDefault, IMPREVISTI_DEFAULT } from "@/lib/seed";
import { giocatoriCoinvolti, tiraSeguito } from "@/lib/chaos-engine";
import { collegaSeguiti, type RigaImprevistoCsv } from "@/lib/events-csv";
import { trovaPacchetto } from "@/lib/packs";
import { campionatoDi } from "@/lib/staff";
import {
  chiudiStagione as chiudiStagioneSocieta,
  isVincoloPresidente,
  registraCambioCategoria,
  sorteggia,
  statoValido,
  vincoloAdeguamento,
  type EsitoStagione,
  type RisultatoSorteggio,
} from "@/lib/societa";
import {
  clampInt,
  ETA_MAX,
  migraCategorie,
  migraTitoliEDurate,
  ETA_MIN,
  normalizzaCarriera,
  OVERALL_MAX,
  OVERALL_MIN,
  pulisciCatene,
  validaBackup,
  type Esito,
} from "@/lib/validation";
import type {
  BackupFile,
  Campionato,
  Carriera,
  ConseguenzaInArrivo,
  Giocatore,
  GiocatoreEreditato,
  Imprevisto,
  ImprevistoRisolto,
  NuovoGiocatore,
  NuovoImprevisto,
  Rng,
  StatoSocieta,
  VoceStorico,
} from "@/types";

export const STORAGE_KEY = "fc-chaos-store";

// ---------------------------------------------------------------------------
// Tipi
// ---------------------------------------------------------------------------

export interface ChaosData {
  carriere: Carriera[];
  carrieraAttivaId: string;
  /** Catalogo condiviso tra tutte le carriere. */
  imprevisti: Imprevisto[];
}

export interface ChaosActions {
  // Carriere
  /** `campionato`: quello di partenza (predefinito: Serie A). Resta modificabile in Società fino al primo sorteggio. */
  creaCarriera: (nome: string, campionato?: Campionato) => string;
  rinominaCarriera: (id: string, nome: string) => void;
  /** Non elimina l'ultima carriera rimasta: restituisce false. */
  eliminaCarriera: (id: string) => boolean;
  selezionaCarriera: (id: string) => void;
  /** Campionato della carriera attiva (regole su osservatori e preparatori). */
  impostaCampionato: (campionato: Campionato) => void;

  // Rosa (carriera attiva)
  aggiungiGiocatore: (g: NuovoGiocatore) => Giocatore;
  aggiungiGiocatori: (lista: NuovoGiocatore[]) => Giocatore[];
  aggiornaGiocatore: (id: string, patch: Partial<Omit<Giocatore, "id">>) => void;
  eliminaGiocatore: (id: string) => void;
  toggleDisponibile: (id: string) => void;
  svuotaRosa: () => void;

  // Imprevisti (catalogo condiviso)
  aggiungiImprevisto: (i: NuovoImprevisto) => Imprevisto;
  /** Aggiunta in blocco (import CSV). */
  aggiungiImprevisti: (lista: NuovoImprevisto[]) => Imprevisto[];
  /** Import CSV: crea gli imprevisti e collega i seguiti indicati per titolo. */
  importaImprevistiCsv: (righe: RigaImprevistoCsv[]) => Imprevisto[];
  aggiornaImprevisto: (id: string, patch: Partial<NuovoImprevisto>) => void;
  eliminaImprevisto: (id: string) => void;
  /** Re-inserisce gli imprevisti di esempio mancanti (senza duplicati). */
  ripristinaImprevistiDefault: () => number;
  /** Aggiunge gli imprevisti mancanti di un pacchetto a tema; restituisce quanti. */
  installaPacchetto: (id: string) => number;
  /** Rimuove gli imprevisti del pacchetto (e le relative catene/conseguenze); restituisce quanti. */
  disinstallaPacchetto: (id: string) => number;

  // Storico (carriera attiva)
  /** Salva il vincolo; se è il seguito di una catena lo toglie dalla coda e tira il dado per il prossimo. */
  accettaImprevisto: (r: ImprevistoRisolto) => VoceStorico;
  /** Alterna In Corso/Completato. Al primo completamento può sbloccare un seguito, che restituisce. */
  toggleStatoVincolo: (id: string) => ConseguenzaInArrivo | null;
  /** Rimuove una conseguenza dalla coda senza accettarla. */
  scartaConseguenza: (id: string) => void;
  eliminaVoceStorico: (id: string) => void;

  // Società (carriera attiva)
  /**
   * Sorteggia il presidente nel campionato attuale, se le condizioni di cambio
   * lo permettono. Chiude i blocchi stipendi del presidente uscente e, se il
   * nuovo blocca gli stipendi, aggiunge il vincolo di adeguamento nello storico.
   */
  sorteggiaPresidente: (rng?: Rng) => Esito<RisultatoSorteggio>;
  /** Chiude la stagione: stagioni di mandato, posizione e, con promozione o retrocessione, nuovo campionato. */
  chiudiStagione: (r: { posizione: number; esito: EsitoStagione }) => Esito<{ campionato: Campionato }>;

  // Backup
  esportaStato: () => BackupFile;
  importaStato: (raw: unknown) => { ok: true } | { ok: false; errore: string };
  reset: () => void;
}

export type ChaosState = ChaosData & ChaosActions;

// ---------------------------------------------------------------------------
// Helpers puri
// ---------------------------------------------------------------------------

export function statoIniziale(): ChaosData {
  const c = carrieraDefault();
  return { carriere: [c], carrieraAttivaId: c.id, imprevisti: imprevistiDefault() };
}

function normalizzaGiocatore(g: NuovoGiocatore): Omit<Giocatore, "id"> {
  return {
    nome: g.nome.trim(),
    ruolo: g.ruolo,
    overall: clampInt(g.overall, OVERALL_MIN, OVERALL_MAX),
    eta: clampInt(g.eta, ETA_MIN, ETA_MAX),
    disponibile: g.disponibile ?? true,
  };
}

function normalizzaImprevisto(i: NuovoImprevisto): NuovoImprevisto {
  return { ...i, titolo: i.titolo.trim(), descrizione: i.descrizione.trim() };
}

function nuovaConseguenza(imprevistoId: string, origineTitolo: string, giocatori: GiocatoreEreditato[]): ConseguenzaInArrivo {
  return { id: nuovoId("seg"), imprevistoId, origineTitolo, giocatori, creataIl: new Date().toISOString() };
}

/** Sostituisce lo stato della società (undefined = nessun presidente). */
function conSocieta(c: Carriera, societa: StatoSocieta | undefined): Carriera {
  const { societa: _vecchia, ...resto } = c;
  void _vecchia;
  return societa ? { ...resto, societa } : resto;
}

/** Applica `fn` alla sola carriera attiva. */
function suCarrieraAttiva(s: ChaosData, fn: (c: Carriera) => Carriera): Pick<ChaosData, "carriere"> {
  return { carriere: s.carriere.map((c) => (c.id === s.carrieraAttivaId ? fn(c) : c)) };
}

export function selezionaCarrieraAttiva(s: ChaosData): Carriera {
  return s.carriere.find((c) => c.id === s.carrieraAttivaId) ?? s.carriere[0];
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useChaosStore = create<ChaosState>()(
  persist(
    (set, get) => ({
      ...statoIniziale(),

      // --- Carriere --------------------------------------------------------
      creaCarriera: (nome, campionato) => {
        const c: Carriera = {
          id: nuovoId("car"),
          nome: nome.trim() || "Nuova carriera",
          ...(campionato ? { campionato } : {}),
          rosa: [],
          storico: [],
          inArrivo: [],
          creataIl: new Date().toISOString(),
        };
        set((s) => ({ carriere: [...s.carriere, c], carrieraAttivaId: c.id }));
        return c.id;
      },

      rinominaCarriera: (id, nome) => {
        const n = nome.trim();
        if (!n) return;
        set((s) => ({ carriere: s.carriere.map((c) => (c.id === id ? { ...c, nome: n } : c)) }));
      },

      eliminaCarriera: (id) => {
        const s = get();
        if (s.carriere.length <= 1 || !s.carriere.some((c) => c.id === id)) return false;
        const carriere = s.carriere.filter((c) => c.id !== id);
        set({
          carriere,
          carrieraAttivaId: s.carrieraAttivaId === id ? carriere[0].id : s.carrieraAttivaId,
        });
        return true;
      },

      selezionaCarriera: (id) => {
        if (get().carriere.some((c) => c.id === id)) set({ carrieraAttivaId: id });
      },

      // Un cambio di campionato è una promozione o retrocessione anche per la società.
      impostaCampionato: (campionato) =>
        set((s) =>
          suCarrieraAttiva(s, (c) => conSocieta({ ...c, campionato }, registraCambioCategoria(c.societa, campionato))),
        ),

      // --- Rosa ------------------------------------------------------------
      aggiungiGiocatore: (g) => get().aggiungiGiocatori([g])[0],

      aggiungiGiocatori: (lista) => {
        const nuovi = lista.map((g) => ({ id: nuovoId("gio"), ...normalizzaGiocatore(g) }));
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, rosa: [...c.rosa, ...nuovi] })));
        return nuovi;
      },

      aggiornaGiocatore: (id, patch) =>
        set((s) =>
          suCarrieraAttiva(s, (c) => ({
            ...c,
            rosa: c.rosa.map((g) => {
              if (g.id !== id) return g;
              const merged = { ...g, ...patch };
              return { id: g.id, ...normalizzaGiocatore(merged) };
            }),
          })),
        ),

      eliminaGiocatore: (id) =>
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, rosa: c.rosa.filter((g) => g.id !== id) }))),

      toggleDisponibile: (id) =>
        set((s) =>
          suCarrieraAttiva(s, (c) => ({
            ...c,
            rosa: c.rosa.map((g) => (g.id === id ? { ...g, disponibile: !g.disponibile } : g)),
          })),
        ),

      svuotaRosa: () => set((s) => suCarrieraAttiva(s, (c) => ({ ...c, rosa: [] }))),

      // --- Imprevisti ------------------------------------------------------
      aggiungiImprevisto: (i) => get().aggiungiImprevisti([i])[0],

      aggiungiImprevisti: (lista) => {
        const nuovi: Imprevisto[] = lista.map((i) => ({ id: nuovoId("imp"), ...normalizzaImprevisto(i) }));
        if (nuovi.length) set((s) => ({ imprevisti: [...s.imprevisti, ...nuovi] }));
        return nuovi;
      },

      importaImprevistiCsv: (righe) => {
        const nuovi = collegaSeguiti(righe, get().imprevisti).map((i) => ({ ...i, ...normalizzaImprevisto(i) }));
        if (nuovi.length) set((s) => ({ imprevisti: [...s.imprevisti, ...nuovi] }));
        return nuovi;
      },

      aggiornaImprevisto: (id, patch) =>
        set((s) => ({
          imprevisti: s.imprevisti.map((i) =>
            i.id === id ? { id, ...normalizzaImprevisto({ ...i, ...patch }) } : i,
          ),
        })),

      eliminaImprevisto: (id) =>
        set((s) => pulisciCatene(s.imprevisti.filter((i) => i.id !== id), s.carriere)),

      ripristinaImprevistiDefault: () => {
        const presenti = new Set(get().imprevisti.map((i) => i.id));
        const mancanti = IMPREVISTI_DEFAULT.filter((i) => !presenti.has(i.id)).map((i) => ({ ...i }));
        if (mancanti.length) set((s) => ({ imprevisti: [...s.imprevisti, ...mancanti] }));
        return mancanti.length;
      },

      installaPacchetto: (id) => {
        const p = trovaPacchetto(id);
        if (!p) return 0;
        const presenti = new Set(get().imprevisti.map((i) => i.id));
        const mancanti = p.imprevisti.filter((i) => !presenti.has(i.id)).map((i) => ({ ...i }));
        if (mancanti.length) set((s) => ({ imprevisti: [...s.imprevisti, ...mancanti] }));
        return mancanti.length;
      },

      disinstallaPacchetto: (id) => {
        const prima = get().imprevisti.length;
        set((s) => pulisciCatene(s.imprevisti.filter((i) => i.pacchetto !== id), s.carriere));
        return prima - get().imprevisti.length;
      },

      // --- Storico ---------------------------------------------------------
      accettaImprevisto: (r) => {
        const giocatori = giocatoriCoinvolti(r);
        // La catena è quella attuale del catalogo (può essere cambiata dopo la rivelazione).
        const attuale = get().imprevisti.find((i) => i.id === r.imprevisto.id) ?? r.imprevisto;
        const scatta = tiraSeguito(attuale, "accettazione", get().imprevisti);
        const voce: VoceStorico = {
          id: nuovoId("sto"),
          imprevistoId: r.imprevisto.id,
          titolo: r.titolo,
          testo: r.testo,
          categoria: r.imprevisto.categoria,
          gravita: r.imprevisto.gravita,
          stato: "In Corso",
          accettatoIl: new Date().toISOString(),
          giocatori,
          seguitoValutato: attuale.seguito?.attivazione === "accettazione",
          ...(r.origine ? { conseguenzaDi: r.origine.titolo } : {}),
        };
        const nuova = scatta ? nuovaConseguenza(scatta.id, r.titolo, giocatori) : null;
        set((s) =>
          suCarrieraAttiva(s, (c) => ({
            ...c,
            storico: [voce, ...c.storico],
            inArrivo: [
              ...c.inArrivo.filter((x) => x.id !== r.origine?.conseguenzaId),
              ...(nuova ? [nuova] : []),
            ],
          })),
        );
        return voce;
      },

      toggleStatoVincolo: (id) => {
        const s = get();
        const voce = selezionaCarrieraAttiva(s).storico.find((v) => v.id === id);
        if (!voce) return null;
        const completa = voce.stato === "In Corso";
        let nuova: ConseguenzaInArrivo | null = null;
        if (completa && !voce.seguitoValutato) {
          const imp = s.imprevisti.find((i) => i.id === voce.imprevistoId);
          const scatta = imp ? tiraSeguito(imp, "completamento", s.imprevisti) : null;
          if (scatta) nuova = nuovaConseguenza(scatta.id, voce.titolo, voce.giocatori ?? []);
        }
        set((st) =>
          suCarrieraAttiva(st, (c) => ({
            ...c,
            storico: c.storico.map((v) =>
              v.id === id
                ? { ...v, stato: completa ? "Completato" : "In Corso", seguitoValutato: v.seguitoValutato || completa }
                : v,
            ),
            inArrivo: nuova ? [...c.inArrivo, nuova] : c.inArrivo,
          })),
        );
        return nuova;
      },

      scartaConseguenza: (id) =>
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, inArrivo: c.inArrivo.filter((x) => x.id !== id) }))),

      eliminaVoceStorico: (id) =>
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, storico: c.storico.filter((v) => v.id !== id) }))),

      // --- Società ---------------------------------------------------------
      sorteggiaPresidente: (rng = Math.random) => {
        const carriera = selezionaCarrieraAttiva(get());
        const campionato = campionatoDi(carriera);
        const esito = sorteggia(carriera.societa, campionato, rng);
        if (!esito.ok) return esito;
        const adeguamento = vincoloAdeguamento(esito.dati.presidente, campionato);
        const nuovoVincolo: VoceStorico[] = adeguamento
          ? [
              {
                id: nuovoId("sto"),
                ...adeguamento,
                categoria: "Società & Finanze",
                gravita: "Media",
                stato: "In Corso",
                accettatoIl: new Date().toISOString(),
                seguitoValutato: true,
              },
            ]
          : [];
        set((s) =>
          suCarrieraAttiva(s, (c) => ({
            ...conSocieta(c, esito.dati.stato),
            storico: [
              ...nuovoVincolo,
              // Il blocco del presidente uscente decade: il suo vincolo è completato.
              ...c.storico.map((v) =>
                isVincoloPresidente(v.imprevistoId) && v.stato === "In Corso"
                  ? { ...v, stato: "Completato" as const, seguitoValutato: true }
                  : v,
              ),
            ],
          })),
        );
        return esito;
      },

      chiudiStagione: (r) => {
        const carriera = selezionaCarrieraAttiva(get());
        const esito = chiudiStagioneSocieta(statoValido(carriera.societa), campionatoDi(carriera), r);
        if (!esito.ok) return esito;
        const { stato, campionato } = esito.dati;
        set((s) => suCarrieraAttiva(s, (c) => conSocieta({ ...c, campionato }, stato)));
        return { ok: true, dati: { campionato } };
      },

      // --- Backup ----------------------------------------------------------
      esportaStato: () => {
        const { carriere, carrieraAttivaId, imprevisti } = get();
        return {
          app: "fc-chaos",
          versione: 1,
          esportatoIl: new Date().toISOString(),
          carriere,
          carrieraAttivaId,
          imprevisti,
        };
      },

      importaStato: (raw) => {
        const esito = validaBackup(raw);
        if (!esito.ok) return esito;
        const { carriere, carrieraAttivaId, imprevisti } = esito.dati;
        set({ carriere, carrieraAttivaId, imprevisti });
        return { ok: true };
      },

      reset: () => set(statoIniziale()),
    }),
    {
      name: STORAGE_KEY,
      version: 4,
      // v1 → v2: le carriere ricevono la coda `inArrivo` (catene di eventi).
      // v2 → v3: "Pre-Partita" e "Spogliatoio & Infortuni" diventano "Partita & Spogliatoio".
      // v3 → v4: tag sostituiti nei titoli salvati, imprevisti partita di una sola partita.
      migrate: (persisted, version) => {
        let dati = persisted as ChaosData;
        if (version < 2 && Array.isArray(dati?.carriere)) {
          dati = { ...dati, carriere: dati.carriere.map(normalizzaCarriera) };
        }
        if (version < 3) dati = migraCategorie(dati);
        if (version < 4 && Array.isArray(dati?.carriere) && Array.isArray(dati.imprevisti)) {
          dati = migraTitoliEDurate({ ...dati, carriere: dati.carriere.map(normalizzaCarriera) });
        }
        return dati;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s): ChaosData => ({
        carriere: s.carriere,
        carrieraAttivaId: s.carrieraAttivaId,
        imprevisti: s.imprevisti,
      }),
      // L'idratazione viene avviata a mano dopo il mount (vedi StoreHydrator)
      // così il primo render client coincide con quello del server.
      skipHydration: true,
    },
  ),
);

// ---------------------------------------------------------------------------
// Hook di idratazione (SSR-safe)
// ---------------------------------------------------------------------------

const subscribeHydration = (cb: () => void) => useChaosStore.persist.onFinishHydration(cb);
const getHydrated = () => useChaosStore.persist.hasHydrated();
const getHydratedServer = () => false;

/** true dopo che lo stato salvato in LocalStorage è stato caricato. */
export function useHasHydrated(): boolean {
  return useSyncExternalStore(subscribeHydration, getHydrated, getHydratedServer);
}

/** Selettore della carriera attiva. */
export function useCarrieraAttiva(): Carriera {
  return useChaosStore(selezionaCarrieraAttiva);
}
