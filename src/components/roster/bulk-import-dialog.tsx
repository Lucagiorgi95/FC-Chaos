"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { parseBulkRoster } from "@/lib/roster-parser";
import type { NuovoGiocatore } from "@/types";

const ESEMPIO = `Marco Venturi, POR, 29, 82
Luca Ferraris, DIF, 27, 81
Pietro Caruso, CEN, 18, 71
Alessio Mancini, ATT, 26, 85`;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImporta: (giocatori: NuovoGiocatore[]) => void;
}

export function BulkImportDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-lg">{props.open && <BulkImportForm {...props} />}</DialogContent>
    </Dialog>
  );
}

export function BulkImportForm({ onOpenChange, onImporta }: Props) {
  const [testo, setTesto] = useState("");
  const { giocatori, errori } = useMemo(() => parseBulkRoster(testo), [testo]);
  const vuoto = testo.trim().length === 0;

  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Importazione rapida</DialogTitle>
        <DialogDescription>
          Un giocatore per riga nel formato <code className="rounded bg-white/10 px-1 font-mono text-xs">Nome, Ruolo, Età, OVR</code>.
          Ruoli: POR, DIF, CEN, ATT.
        </DialogDescription>
      </DialogHeader>

      <Textarea
        aria-label="Elenco giocatori"
        value={testo}
        onChange={(e) => setTesto(e.target.value)}
        placeholder={ESEMPIO}
        rows={8}
        spellCheck={false}
        className="max-h-64 font-mono text-xs"
      />

      {!vuoto && (
        <div className="grid gap-2 text-sm" aria-live="polite">
          <p className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="size-4" aria-hidden />
            {giocatori.length} {giocatori.length === 1 ? "giocatore valido" : "giocatori validi"}
          </p>
          {errori.length > 0 && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="mb-1.5 flex items-center gap-2 font-medium text-amber-400">
                <AlertTriangle className="size-4" aria-hidden />
                {errori.length} {errori.length === 1 ? "riga con errori" : "righe con errori"} (verranno ignorate)
              </p>
              <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
                {errori.map((e) => (
                  <li key={e.riga}>
                    <span className="font-mono text-amber-300">Riga {e.riga}:</span>{" "}
                    <span className="text-muted-foreground">«{e.contenuto}»</span> — {e.messaggio}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => setTesto(ESEMPIO)} className="sm:mr-auto">
          Usa esempio
        </Button>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        <Button
          type="button"
          disabled={giocatori.length === 0}
          onClick={() => {
            onImporta(giocatori);
            onOpenChange(false);
          }}
        >
          Importa {giocatori.length > 0 ? giocatori.length : ""}
        </Button>
      </DialogFooter>
    </div>
  );
}
