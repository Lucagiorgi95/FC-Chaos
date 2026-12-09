"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Link2, Package, Pencil, Plus, RotateCcw, Siren, Trash2, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CategoriaBadge, GravitaBadge } from "@/components/badges";
import { ConfirmDialog } from "@/components/dialogs";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { DescrizioneConTag } from "@/components/tag-text";
import { EventFormDialog } from "@/components/events/event-form-dialog";
import { CsvImportDialog } from "@/components/events/csv-import-dialog";
import { PacksDialog } from "@/components/events/packs-dialog";
import { trovaPacchetto } from "@/lib/packs";
import { useChaosStore } from "@/store/useChaosStore";
import { filtraPerCategoria } from "@/lib/chaos-engine";
import { CATEGORIA_META, GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import { CATEGORIE, GRAVITA, type FiltroCategoria, type Imprevisto } from "@/types";

type Modale =
  | { tipo: "nuovo" }
  | { tipo: "modifica"; imprevisto: Imprevisto }
  | { tipo: "elimina"; imprevisto: Imprevisto }
  | { tipo: "csv" }
  | { tipo: "pacchetti" }
  | null;

const ORDINE_GRAVITA = { Catastrofica: 0, Media: 1, Bassa: 2 } as const;

export function EventsView() {
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const azioni = useChaosStore.getState();
  const [filtro, setFiltro] = useState<FiltroCategoria>("Tutte");
  const [modale, setModale] = useState<Modale>(null);
  const chiudi = (open: boolean) => !open && setModale(null);

  const visibili = useMemo(
    () =>
      filtraPerCategoria(imprevisti, filtro).sort(
        (a, b) => ORDINE_GRAVITA[a.gravita] - ORDINE_GRAVITA[b.gravita] || a.titolo.localeCompare(b.titolo),
      ),
    [imprevisti, filtro],
  );

  const titoli = useMemo(() => new Map(imprevisti.map((i) => [i.id, i.titolo])), [imprevisti]);
  const conteggio = GRAVITA.map((g) => ({ g, n: imprevisti.filter((i) => i.gravita === g).length }));

  return (
    <>
      <PageHeader
        kicker="Catalogo condiviso"
        titolo="Imprevisti"
        descrizione="Valgono per tutte le carriere. Crea i tuoi eventi con i tag dinamici."
        azioni={
          <>
            <Button
              variant="outline"
              onClick={() => {
                const n = azioni.ripristinaImprevistiDefault();
                if (n) toast.success(`${n} imprevisti di esempio ripristinati`);
                else toast.info("Gli imprevisti di esempio sono già tutti presenti");
              }}
            >
              <RotateCcw /> Esempi
            </Button>
            <Button variant="outline" onClick={() => setModale({ tipo: "pacchetti" })}>
              <Package /> Pacchetti
            </Button>
            <Button variant="outline" onClick={() => setModale({ tipo: "csv" })}>
              <FileSpreadsheet /> Importa CSV
            </Button>
            <Button onClick={() => setModale({ tipo: "nuovo" })}>
              <Plus /> Nuovo imprevisto
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-2">
        {conteggio.map(({ g, n }) => (
          <div key={g} className={cn("rounded-xl border bg-card px-3 py-2.5", GRAVITA_META[g].bordo)}>
            <p className={cn("text-[11px] font-bold uppercase tracking-wider", GRAVITA_META[g].testo)}>{g}</p>
            <p className="text-2xl font-black tabular-nums">{n}</p>
          </div>
        ))}
      </div>

      <Segmented
        className="mb-4"
        ariaLabel="Filtra per categoria"
        value={filtro}
        onChange={setFiltro}
        opzioni={[
          { valore: "Tutte" as const, label: "Tutte" },
          ...CATEGORIE.map((c) => ({ valore: c, label: CATEGORIA_META[c].breve })),
        ]}
      />

      {visibili.length === 0 ? (
        <EmptyState
          icona={<Siren className="size-5" />}
          titolo="Nessun imprevisto"
          testo={filtro === "Tutte" ? "Il catalogo è vuoto. Crea il primo imprevisto o ripristina gli esempi." : "Nessun imprevisto in questa categoria."}
          azione={
            <Button onClick={() => setModale({ tipo: "nuovo" })}>
              <Plus /> Nuovo imprevisto
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visibili.map((imp) => (
            <li
              key={imp.id}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-xl border border-white/5 bg-card p-4 pl-5",
              )}
            >
              <span className={cn("absolute inset-y-0 left-0 w-1", GRAVITA_META[imp.gravita].barra)} aria-hidden />
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <GravitaBadge gravita={imp.gravita} />
                <CategoriaBadge categoria={imp.categoria} />
                {imp.soloSeguito && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-300 ring-1 ring-violet-500/30">
                    <Workflow className="size-3" aria-hidden /> Solo seguito
                  </span>
                )}
                {imp.pacchetto && trovaPacchetto(imp.pacchetto) && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-300 ring-1 ring-white/10">
                    <Package className="size-3" aria-hidden /> {trovaPacchetto(imp.pacchetto)!.nome}
                  </span>
                )}
              </div>
              <h3 className="font-bold leading-snug">{imp.titolo}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-muted-foreground">
                <DescrizioneConTag testo={imp.descrizione} />
              </p>
              {imp.seguito && (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-violet-300">
                  <Link2 className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">
                    Seguito: {titoli.get(imp.seguito.imprevistoId) ?? "?"} ·{" "}
                    {imp.seguito.attivazione === "accettazione" ? "all'accettazione" : "al completamento"} ·{" "}
                    {imp.seguito.probabilita}%
                  </span>
                </p>
              )}
              <div className="mt-3 flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => setModale({ tipo: "modifica", imprevisto: imp })}>
                  <Pencil /> Modifica
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={`Elimina ${imp.titolo}`}
                  onClick={() => setModale({ tipo: "elimina", imprevisto: imp })}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <EventFormDialog
        open={modale?.tipo === "nuovo" || modale?.tipo === "modifica"}
        onOpenChange={chiudi}
        imprevisto={modale?.tipo === "modifica" ? modale.imprevisto : null}
        catalogo={imprevisti}
        onSalva={(dati) => {
          if (modale?.tipo === "modifica") {
            azioni.aggiornaImprevisto(modale.imprevisto.id, dati);
            toast.success("Imprevisto aggiornato");
          } else {
            azioni.aggiungiImprevisto(dati);
            toast.success("Imprevisto creato");
          }
        }}
      />
      <PacksDialog open={modale?.tipo === "pacchetti"} onOpenChange={chiudi} />
      <CsvImportDialog
        open={modale?.tipo === "csv"}
        onOpenChange={chiudi}
        esistenti={imprevisti}
        onImporta={(lista) => {
          azioni.importaImprevistiCsv(lista);
          toast.success(`${lista.length} imprevisti importati`);
        }}
      />
      <ConfirmDialog
        open={modale?.tipo === "elimina"}
        onOpenChange={chiudi}
        titolo={modale?.tipo === "elimina" ? `Eliminare «${modale.imprevisto.titolo}»?` : ""}
        descrizione="L'imprevisto sparirà dal catalogo di tutte le carriere. Lo storico già accettato non viene toccato."
        onConferma={() => modale?.tipo === "elimina" && azioni.eliminaImprevisto(modale.imprevisto.id)}
      />
    </>
  );
}
