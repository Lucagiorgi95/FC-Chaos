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
    const titolo = imprevisti.find((i) => i.id === nuova.imprevistoId)?.titolo ?? "Conseguenza";
    toast("Si è innescata una catena", {
      description: "«" + titolo + "» è in arrivo nel Generatore.",
      action: { label: "Vai", onClick: () => router.push("/") },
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
            <Button render={<Link href="/" />} nativeButton={false}>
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
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/5 sm:w-48" aria-hidden>
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500"
                style={{ width: `${storico.length ? (nCompletati / storico.length) * 100 : 0}%` }}
              />
            </div>
          </div>

          {visibili.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-muted-foreground">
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
                        "relative flex gap-3 overflow-hidden rounded-xl border border-white/5 bg-card p-4 pl-5",
                        completato && "opacity-60",
                      )}
                    >
                      <span className={cn("absolute inset-y-0 left-0 w-1", GRAVITA_META[v.gravita].barra)} aria-hidden />
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={completato}
                        aria-label={`Segna «${v.titolo}» come ${completato ? "in corso" : "completato"}`}
                        onClick={() => alterna(v)}
                        className="mt-0.5 shrink-0 self-start rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {completato ? (
                          <CheckCircle2 className="size-6 text-primary" />
                        ) : (
                          <Circle className="size-6 text-muted-foreground hover:text-primary" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                          <GravitaBadge gravita={v.gravita} />
                          <CategoriaBadge categoria={v.categoria} />
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                              completato ? "bg-primary/15 text-primary" : "bg-white/5 text-muted-foreground",
                            )}
                          >
                            {v.stato}
                          </span>
                        </div>
                        <h3 className={cn("font-bold leading-snug", completato && "line-through decoration-primary/60")}>
                          {v.titolo}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-300">{v.testo}</p>
                        {v.conseguenzaDi && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-violet-300">
                            <Link2 className="size-3.5" aria-hidden /> Conseguenza di «{v.conseguenzaDi}»
                          </p>
                        )}
                        <p className="mt-2 text-xs text-muted-foreground">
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
