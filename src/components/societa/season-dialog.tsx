"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/segmented";
import {
  campionatoDopo,
  ESITI_STAGIONE,
  esitoPossibile,
  POSIZIONE_MAX,
  POSIZIONE_MIN,
  type EsitoStagione,
} from "@/lib/societa";
import type { Campionato } from "@/types";

const ETICHETTA_ESITO: Record<EsitoStagione, string> = {
  nessuno: "Nessun cambio",
  promozione: "Promozione",
  retrocessione: "Retrocessione",
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  campionato: Campionato;
  onConferma: (r: { posizione: number; esito: EsitoStagione }) => void;
}

/** Fine stagione: posizione finale ed eventuale promozione o retrocessione. */
export function SeasonDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>{props.open && <SeasonForm {...props} />}</DialogContent>
    </Dialog>
  );
}

function SeasonForm({ onOpenChange, campionato, onConferma }: Props) {
  const [posizione, setPosizione] = useState("");
  const [esito, setEsito] = useState<EsitoStagione>("nessuno");
  const n = Number(posizione);
  const valida = posizione.trim() !== "" && Number.isInteger(n) && n >= POSIZIONE_MIN && n <= POSIZIONE_MAX;
  const nuovo = campionatoDopo(campionato, esito);

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valida) return;
        onConferma({ posizione: n, esito });
        onOpenChange(false);
      }}
    >
      <DialogHeader>
        <DialogTitle>Chiudi la stagione</DialogTitle>
        <DialogDescription>
          Il presidente in carica guadagna una stagione di mandato. Con promozione o retrocessione il campionato della
          carriera si aggiorna da solo.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="posizione-finale">Posizione finale in {campionato}</Label>
        <Input
          id="posizione-finale"
          type="number"
          inputMode="numeric"
          min={POSIZIONE_MIN}
          max={POSIZIONE_MAX}
          autoFocus
          value={posizione}
          onChange={(e) => setPosizione(e.target.value)}
          placeholder="es. 5"
        />
      </div>
      <div className="grid gap-2">
        <p className="text-sm font-medium">Esito</p>
        <Segmented
          ariaLabel="Esito della stagione"
          value={esito}
          onChange={setEsito}
          opzioni={ESITI_STAGIONE.filter((e) => esitoPossibile(campionato, e)).map((e) => ({
            valore: e,
            label: ETICHETTA_ESITO[e],
          }))}
        />
        {nuovo !== campionato && <p className="text-xs text-muted-foreground">La prossima stagione giochi in {nuovo}.</p>}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        <Button type="submit" disabled={!valida}>
          Chiudi stagione
        </Button>
      </DialogFooter>
    </form>
  );
}
