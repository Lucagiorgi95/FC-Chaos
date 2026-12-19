"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { CheckCircle2, Circle, Dices, History, Link2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CategoriaBadge, GravitaBadge } from "@/components/badges";
import { ConfirmDialog } from "@/components/dialogs";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { titoloGenerico } from "@/lib/chaos-engine";
import { GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import type { VoceStorico } from "@/types";

type Filtro = "In Corso" | "Completato" | "Tutti";

const formatoData = new Intl.DateTimeFormat("it-IT", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function HistoryView() {
  const carriera = useCarrieraAttiva();
  const azioni = useChaosStore.getState();
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const router = useRouter();

  const alterna = (v: VoceStorico) => {
    const nuova = azioni.toggleStatoVincolo(v.id);
    if (!nuova) return;
    const titolo = titoloGenerico(imprevisti.find((i) => i.id === nuova.imprevistoId)?.titolo ?? "Conseguenza");
    toast("Si è innescata una catena", {
      description: "«" + titolo + "» è in arrivo nel Generatore.",
      action: { label: "Vai", onClick: () => router.push("/generatore") },
    });
  };
  const [filtro, setFiltro] = useState<Filtro>("In Corso");
  const [daEliminare, setDaEliminare] = useState<VoceStorico | null>(null);

  const storico = carriera.storico;
  const nInCorso = storico.filter((v) => v.stato === "In Corso").length;
  const nCompletati = storico.length - nInCorso;
  const visibili = useMemo(
    () => (filtro === "Tutti" ? storico : storico.filter((v) => v.stato === filtro)),
    [storico, filtro],
  );

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="Storico & Vincoli"
        descrizione="Gli imprevisti accettati in questa carriera. Spunta un vincolo quando lo hai rispettato fino in fondo."
      />

      {storico.length === 0 ? (
        <EmptyState
          icona={<History className="size-5" />}
          titolo="Nessun vincolo attivo"
          testo="Quando accetti un imprevisto dal Generatore, comparirà qui come vincolo da rispettare."
          azione={
            <Button render={<Link href="/generatore" />} nativeButton={false}>
              <Dices /> Vai al Generatore
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented
              ariaLabel="Filtra per stato"
              value={filtro}
              onChange={setFiltro}
              opzioni={[
                { valore: "In Corso", label: `In corso (${nInCorso})` },
                { valore: "Completato", label: `Completati (${nCompletati})` },
                { valore: "Tutti", label: `Tutti (${storico.length})` },
              ]}
            />
            <div className="flex w-full items-center gap-3 sm:w-64" aria-hidden>
              <span className="eyebrow shrink-0 text-muted-foreground">Rispettati</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-primary shadow-[0_0_10px_var(--color-volt)] transition-[width] duration-500"
                  style={{ width: `${storico.length ? (nCompletati / storico.length) * 100 : 0}%` }}
                />
              </div>
              <span className="display shrink-0 text-xl tabular-nums">
                {nCompletati}
                <span className="text-muted-foreground">/{storico.length}</span>
              </span>
            </div>
          </div>

          {visibili.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
              {filtro === "In Corso" ? "Nessun vincolo in corso: tutto rispettato! 🎉" : "Nessun vincolo completato per ora."}
            </p>
          ) : (
            <ul className="grid gap-3">
              <AnimatePresence initial={false}>
                {visibili.map((v) => {
                  const completato = v.stato === "Completato";
                  return (
                    <m.li
                      key={v.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      className={cn(
                        "surface relative flex gap-4 overflow-hidden rounded-2xl p-5 pl-6",
                        completato && "opacity-55",
                      )}
                    >
                      <span className={cn("absolute inset-y-0 left-0 w-[3px]", GRAVITA_META[v.gravita].barra)} aria-hidden />
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={completato}
                        aria-label={`Segna «${v.titolo}» come ${completato ? "in corso" : "completato"}`}
                        onClick={() => alterna(v)}
                        className="mt-0.5 shrink-0 self-start rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {completato ? (
                          <CheckCircle2 className="size-6 text-primary drop-shadow-[0_0_6px_var(--color-volt)]" />
                        ) : (
                          <Circle className="size-6 text-muted-foreground/60 transition-colors hover:text-primary" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          <GravitaBadge gravita={v.gravita} />
                          <CategoriaBadge categoria={v.categoria} />
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
                              completato ? "bg-primary/10 text-primary ring-primary/25" : "bg-white/[0.04] text-muted-foreground ring-white/[0.08]",
                            )}
                          >
                            {v.stato}
                          </span>
                        </div>
                        <h3 className={cn("display text-2xl italic", completato && "line-through decoration-primary/60 decoration-2")}>
                          {v.titolo}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-foreground/80">{v.testo}</p>
                        {v.conseguenzaDi && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-violet-300">
                            <Link2 className="size-3.5" aria-hidden /> Conseguenza di «{v.conseguenzaDi}»
                          </p>
                        )}
                        <p className="mt-3 text-xs text-muted-foreground/80">
                          Accettato il <time dateTime={v.accettatoIl}>{formatoData.format(new Date(v.accettatoIl))}</time>
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0 self-start text-muted-foreground hover:text-destructive"
                        aria-label={`Elimina «${v.titolo}» dallo storico`}
                        onClick={() => setDaEliminare(v)}
                      >
                        <Trash2 />
                      </Button>
                    </m.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        open={daEliminare !== null}
        onOpenChange={(open) => !open && setDaEliminare(null)}
        titolo="Eliminare dallo storico?"
        descrizione={daEliminare ? `«${daEliminare.titolo}» verrà rimosso dallo storico di questa carriera.` : ""}
        onConferma={() => daEliminare && azioni.eliminaVoceStorico(daEliminare.id)}
      />
    </>
  );
}
