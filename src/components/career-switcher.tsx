"use client";

import { useState } from "react";
import { Check, ChevronsUpDown, Pencil, Plus, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog, PromptDialog } from "@/components/dialogs";
import { Segmented } from "@/components/segmented";
import { CAMPIONATO_DEFAULT } from "@/lib/staff";
import { CAMPIONATI, type Campionato } from "@/types";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { cn } from "@/lib/utils";

type Modale = null | "nuova" | "rinomina" | "elimina";

export function CareerSwitcher({ className }: { className?: string }) {
  const carriere = useChaosStore((s) => s.carriere);
  const attiva = useCarrieraAttiva();
  const { creaCarriera, rinominaCarriera, eliminaCarriera, selezionaCarriera } = useChaosStore.getState();
  const [modale, setModale] = useState<Modale>(null);
  const [campionato, setCampionato] = useState<Campionato>(CAMPIONATO_DEFAULT);

  const chiudi = (open: boolean) => !open && setModale(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Cambia carriera"
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-lg border border-border bg-white/[0.04] px-2.5 py-2 text-left text-sm transition-colors outline-none hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <Trophy className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 truncate font-semibold">{attiva.nome}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Carriere ({carriere.length})</DropdownMenuLabel>
            {carriere.map((c) => (
              <DropdownMenuItem key={c.id} onClick={() => selezionaCarriera(c.id)}>
                <Check className={cn("size-4", c.id === attiva.id ? "opacity-100 text-primary" : "opacity-0")} />
                <span className="flex-1 truncate">{c.nome}</span>
                <span className="text-xs text-muted-foreground">{c.rosa.length} gioc.</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => {
              setCampionato(CAMPIONATO_DEFAULT);
              setModale("nuova");
            }}
          >
            <Plus className="size-4" /> Nuova carriera
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setModale("rinomina")}>
            <Pencil className="size-4" /> Rinomina «{attiva.nome}»
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={carriere.length <= 1}
            onClick={() => setModale("elimina")}
          >
            <Trash2 className="size-4" /> Elimina carriera
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PromptDialog
        open={modale === "nuova"}
        onOpenChange={chiudi}
        titolo="Nuova carriera"
        descrizione="Ogni carriera ha la sua rosa e il suo storico. Il catalogo imprevisti è condiviso."
        etichetta="Nome della carriera"
        placeholder="Es. Rifondazione 2027"
        conferma="Crea"
        onConferma={(nome) => {
          creaCarriera(nome, campionato);
          toast.success(`Carriera «${nome}» creata`, { description: `Si parte dalla ${campionato}.` });
        }}
      >
        <div className="grid gap-2">
          <p className="text-sm font-medium">Campionato di partenza</p>
          <Segmented
            ariaLabel="Campionato di partenza"
            value={campionato}
            onChange={setCampionato}
            opzioni={CAMPIONATI.map((c) => ({ valore: c, label: c }))}
          />
          <p className="text-xs text-muted-foreground">Decide i presidenti sorteggiabili, lo staff e il tetto stipendi.</p>
        </div>
      </PromptDialog>
      <PromptDialog
        open={modale === "rinomina"}
        onOpenChange={chiudi}
        titolo="Rinomina carriera"
        etichetta="Nuovo nome"
        valoreIniziale={attiva.nome}
        onConferma={(nome) => rinominaCarriera(attiva.id, nome)}
      />
      <ConfirmDialog
        open={modale === "elimina"}
        onOpenChange={chiudi}
        titolo={`Eliminare «${attiva.nome}»?`}
        descrizione="Rosa e storico di questa carriera verranno cancellati definitivamente. Gli imprevisti del catalogo restano."
        onConferma={() => {
          if (eliminaCarriera(attiva.id)) toast.success("Carriera eliminata");
        }}
      />
    </>
  );
}
