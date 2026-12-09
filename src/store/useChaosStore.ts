import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { nuovoId } from "@/lib/ids";
import { carrieraDefault, imprevistiDefault, IMPREVISTI_DEFAULT } from "@/lib/seed";
import { clampInt, ETA_MAX, ETA_MIN, OVERALL_MAX, OVERALL_MIN, validaBackup } from "@/lib/validation";
import type {
  BackupFile,
  Carriera,
  Giocatore,
  Imprevisto,
  ImprevistoRisolto,
  NuovoGiocatore,
  NuovoImprevisto,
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
  creaCarriera: (nome: string) => string;
  rinominaCarriera: (id: string, nome: string) => void;
  /** Non elimina l'ultima carriera rimasta: restituisce false. */
  eliminaCarriera: (id: string) => boolean;
  selezionaCarriera: (id: string) => void;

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
  aggiornaImprevisto: (id: string, patch: Partial<NuovoImprevisto>) => void;
  eliminaImprevisto: (id: string) => void;
  /** Re-inserisce gli imprevisti di esempio mancanti (senza duplicati). */
  ripristinaImprevistiDefault: () => number;

  // Storico (carriera attiva)
  accettaImprevisto: (r: ImprevistoRisolto) => VoceStorico;
  toggleStatoVincolo: (id: string) => void;
  eliminaVoceStorico: (id: string) => void;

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
      creaCarriera: (nome) => {
        const c: Carriera = {
          id: nuovoId("car"),
          nome: nome.trim() || "Nuova carriera",
          rosa: [],
          storico: [],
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

      aggiornaImprevisto: (id, patch) =>
        set((s) => ({
          imprevisti: s.imprevisti.map((i) =>
            i.id === id ? { id, ...normalizzaImprevisto({ ...i, ...patch }) } : i,
          ),
        })),

      eliminaImprevisto: (id) => set((s) => ({ imprevisti: s.imprevisti.filter((i) => i.id !== id) })),

      ripristinaImprevistiDefault: () => {
        const presenti = new Set(get().imprevisti.map((i) => i.id));
        const mancanti = IMPREVISTI_DEFAULT.filter((i) => !presenti.has(i.id)).map((i) => ({ ...i }));
        if (mancanti.length) set((s) => ({ imprevisti: [...s.imprevisti, ...mancanti] }));
        return mancanti.length;
      },

      // --- Storico ---------------------------------------------------------
      accettaImprevisto: (r) => {
        const voce: VoceStorico = {
          id: nuovoId("sto"),
          imprevistoId: r.imprevisto.id,
          titolo: r.imprevisto.titolo,
          testo: r.testo,
          categoria: r.imprevisto.categoria,
          gravita: r.imprevisto.gravita,
          stato: "In Corso",
          accettatoIl: new Date().toISOString(),
        };
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, storico: [voce, ...c.storico] })));
        return voce;
      },

      toggleStatoVincolo: (id) =>
        set((s) =>
          suCarrieraAttiva(s, (c) => ({
            ...c,
            storico: c.storico.map((v) =>
              v.id === id ? { ...v, stato: v.stato === "In Corso" ? "Completato" : "In Corso" } : v,
            ),
          })),
        ),

      eliminaVoceStorico: (id) =>
        set((s) => suCarrieraAttiva(s, (c) => ({ ...c, storico: c.storico.filter((v) => v.id !== id) }))),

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
      version: 1,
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
