"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Segmented } from "@/components/segmented";
import { ETA_MAX, ETA_MIN, OVERALL_MAX, OVERALL_MIN } from "@/lib/validation";
import { RUOLI, type Giocatore, type NuovoGiocatore, type Ruolo } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Se presente, il dialog è in modalità modifica. */
  giocatore?: Giocatore | null;
  onSalva: (g: NuovoGiocatore & { disponibile: boolean }) => void;
}

export function PlayerFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">{props.open && <PlayerForm {...props} />}</DialogContent>
    </Dialog>
  );
}

function PlayerForm({ onOpenChange, giocatore, onSalva }: Props) {
  const [nome, setNome] = useState(giocatore?.nome ?? "");
  const [ruolo, setRuolo] = useState<Ruolo>(giocatore?.ruolo ?? "CEN");
  const [eta, setEta] = useState(String(giocatore?.eta ?? 24));
  const [overall, setOverall] = useState(String(giocatore?.overall ?? 70));
  const [disponibile, setDisponibile] = useState(giocatore?.disponibile ?? true);

  const etaN = Number(eta);
  const ovrN = Number(overall);
  const errori = {
    nome: nome.trim() ? null : "Inserisci un nome.",
    eta: Number.isInteger(etaN) && etaN >= ETA_MIN && etaN <= ETA_MAX ? null : `Tra ${ETA_MIN} e ${ETA_MAX}.`,
    overall:
      Number.isInteger(ovrN) && ovrN >= OVERALL_MIN && ovrN <= OVERALL_MAX ? null : `Tra ${OVERALL_MIN} e ${OVERALL_MAX}.`,
  };
  const valido = !errori.nome && !errori.eta && !errori.overall;

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        onSalva({ nome: nome.trim(), ruolo, eta: etaN, overall: ovrN, disponibile });
        onOpenChange(false);
      }}
    >
      <DialogHeader>
        <DialogTitle>{giocatore ? "Modifica giocatore" : "Nuovo giocatore"}</DialogTitle>
        <DialogDescription>I dati vengono usati dai tag {"{GIOCATORE}"}, {"{TITOLARE}"} e {"{GIOVANE}"}.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <Label htmlFor="pf-nome">Nome</Label>
        <Input
          id="pf-nome"
          autoFocus
          value={nome}
          maxLength={40}
          placeholder="Es. Marco Venturi"
          aria-invalid={!!errori.nome && nome.length > 0}
          onChange={(e) => setNome(e.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label>Ruolo</Label>
        <Segmented
          ariaLabel="Ruolo"
          value={ruolo}
          onChange={setRuolo}
          opzioni={RUOLI.map((r) => ({ valore: r, label: r }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="pf-eta">Età</Label>
          <Input
            id="pf-eta"
            type="number"
            inputMode="numeric"
            min={ETA_MIN}
            max={ETA_MAX}
            value={eta}
            aria-invalid={!!errori.eta}
            onChange={(e) => setEta(e.target.value)}
          />
          {errori.eta && <p className="text-xs text-destructive">{errori.eta}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="pf-ovr">Overall</Label>
          <Input
            id="pf-ovr"
            type="number"
            inputMode="numeric"
            min={OVERALL_MIN}
            max={OVERALL_MAX}
            value={overall}
            aria-invalid={!!errori.overall}
            onChange={(e) => setOverall(e.target.value)}
          />
          {errori.overall && <p className="text-xs text-destructive">{errori.overall}</p>}
        </div>
      </div>

      <label className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5">
        <span className="text-sm">
          Disponibile
          <span className="block text-xs text-muted-foreground">Gli indisponibili non escono con {"{GIOCATORE}"}</span>
        </span>
        <Switch checked={disponibile} onCheckedChange={setDisponibile} />
      </label>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        <Button type="submit" disabled={!valido}>
          {giocatore ? "Salva modifiche" : "Aggiungi"}
        </Button>
      </DialogFooter>
    </form>
  );
}
