"use client";

import { useState } from "react";
import { Check, Link2, Package, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { GRAVITA_META } from "@/lib/ui-meta";
import { PACCHETTI, statoPacchetto, type PacchettoTema } from "@/lib/packs";
import { cn } from "@/lib/utils";
import { useChaosStore } from "@/store/useChaosStore";
import { GRAVITA } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PacksDialog({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="size-5 text-primary" aria-hidden /> Pacchetti a tema
          </DialogTitle>
          <DialogDescription>
            Raccolte pronte di imprevisti, con catene già collegate. Puoi modificarli dopo l&apos;installazione;
            reinstallare aggiunge solo quelli mancanti.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3">
          {PACCHETTI.map((p) => (
            <SchedaPacchetto key={p.id} pacchetto={p} />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function SchedaPacchetto({ pacchetto: p }: { pacchetto: PacchettoTema }) {
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const [conferma, setConferma] = useState(false);
  const { installati, totale, stato } = statoPacchetto(p, imprevisti);
  const catene = p.imprevisti.filter((i) => i.seguito).length;

  const installa = () => {
    const n = useChaosStore.getState().installaPacchetto(p.id);
    toast.success(`«${p.nome}»: ${n} imprevisti aggiunti`);
  };
  const rimuovi = () => {
    const n = useChaosStore.getState().disinstallaPacchetto(p.id);
    setConferma(false);
    toast.success(`«${p.nome}»: ${n} imprevisti rimossi`);
  };

  return (
    <li
      aria-label={`Pacchetto ${p.nome}`}
      className={cn("rounded-xl bg-gradient-to-br p-4 ring-1", p.accento)}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="display flex items-center gap-2 text-2xl italic">
            {p.nome}
            {stato === "installato" && (
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary ring-1 ring-inset ring-primary/25">
                <Check className="size-3" aria-hidden /> Installato
              </span>
            )}
            {stato === "parziale" && (
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {installati}/{totale} installati
              </span>
            )}
          </h3>
          <p className="mt-1 text-sm text-foreground/75">{p.descrizione}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>{totale} imprevisti</span>
            {GRAVITA.map((g) => (
              <span key={g} className={GRAVITA_META[g].testo}>
                {p.imprevisti.filter((i) => i.gravita === g).length} {g}
              </span>
            ))}
            <span className="inline-flex items-center gap-1 text-violet-300">
              <Link2 className="size-3" aria-hidden /> {catene} catene
            </span>
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {stato !== "installato" && (
            <Button size="sm" onClick={installa}>
              {stato === "parziale" ? "Completa" : "Installa"}
            </Button>
          )}
          {stato !== "assente" &&
            (conferma ? (
              <>
                <Button size="sm" variant="destructive" onClick={rimuovi}>
                  Conferma rimozione
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConferma(false)}>
                  Annulla
                </Button>
              </>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setConferma(true)} aria-label={`Rimuovi ${p.nome}`}>
                <Trash2 /> Rimuovi
              </Button>
            ))}
        </div>
      </div>
      {conferma && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          Verranno eliminati dal catalogo tutti gli imprevisti del pacchetto, anche se li hai modificati, e le relative
          conseguenze in arrivo. Lo storico resta.
        </p>
      )}
    </li>
  );
}
