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
import { filtraPerCategoria, limitaPartite, titoloGenerico } from "@/lib/chaos-engine";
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

  const titoli = useMemo(() => new Map(imprevisti.map((i) => [i.id, titoloGenerico(i.titolo)])), [imprevisti]);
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

      <div className="mb-6 grid grid-cols-3 gap-3">
        {conteggio.map(({ g, n }) => (
          <div key={g} className="surface relative overflow-hidden rounded-2xl px-4 py-3.5">
            <span className={cn("absolute inset-x-0 top-0 h-[2px]", GRAVITA_META[g].barra)} aria-hidden />
            <p className={cn("eyebrow", GRAVITA_META[g].testo)}>{g}</p>
            <p className="display mt-1.5 text-4xl tabular-nums">{n}</p>
          </div>
        ))}
      </div>

      <Segmented
        className="mb-5"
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
                "surface group relative flex flex-col overflow-hidden rounded-2xl p-5 pl-6 transition-colors hover:border-white/[0.12]",
              )}
            >
              <span className={cn("absolute inset-y-0 left-0 w-[3px]", GRAVITA_META[imp.gravita].barra)} aria-hidden />
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <GravitaBadge gravita={imp.gravita} />
                <CategoriaBadge categoria={imp.categoria} />
                {imp.soloSeguito && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-violet-400/10 px-2 py-0.5 text-[11px] font-semibold text-violet-300 ring-1 ring-inset ring-violet-400/30">
                    <Workflow className="size-3" aria-hidden /> Solo seguito
                  </span>
                )}
                {imp.pacchetto && trovaPacchetto(imp.pacchetto) && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] font-semibold text-foreground/75 ring-1 ring-inset ring-white/[0.08]">
                    <Package className="size-3" aria-hidden /> {trovaPacchetto(imp.pacchetto)!.nome}
                  </span>
                )}
              </div>
              <h3 className="display text-[1.65rem] italic">
                <DescrizioneConTag testo={limitaPartite(imp.titolo, imp.categoria)} />
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                <DescrizioneConTag testo={limitaPartite(imp.descrizione, imp.categoria)} />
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
              <div className="mt-4 flex justify-end gap-1 border-t border-white/[0.05] pt-3">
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
