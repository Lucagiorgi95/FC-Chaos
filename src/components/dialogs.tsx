"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titolo: string;
  descrizione: ReactNode;
  conferma?: string;
  onConferma: () => void;
}

/** Conferma per azioni distruttive. */
export function ConfirmDialog({
  open,
  onOpenChange,
  titolo,
  descrizione,
  conferma = "Elimina",
  onConferma,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titolo}</AlertDialogTitle>
          <AlertDialogDescription>{descrizione}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              onConferma();
              onOpenChange(false);
            }}
          >
            {conferma}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface PromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titolo: string;
  descrizione?: string;
  etichetta: string;
  valoreIniziale?: string;
  placeholder?: string;
  conferma?: string;
  /** Altri campi, sotto quello di testo. */
  children?: ReactNode;
  onConferma: (valore: string) => void;
}

/** Dialog con un singolo campo di testo (crea / rinomina). */
export function PromptDialog(props: PromptDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        {/* Rimontato a ogni apertura: il campo riparte dal valore iniziale. */}
        {props.open && <PromptForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function PromptForm({
  onOpenChange,
  titolo,
  descrizione,
  etichetta,
  valoreIniziale = "",
  placeholder,
  conferma = "Salva",
  children,
  onConferma,
}: PromptDialogProps) {
  const [valore, setValore] = useState(valoreIniziale);
  const valido = valore.trim().length > 0;
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        onConferma(valore.trim());
        onOpenChange(false);
      }}
    >
      <DialogHeader>
        <DialogTitle>{titolo}</DialogTitle>
        {descrizione && <DialogDescription>{descrizione}</DialogDescription>}
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="prompt-input">{etichetta}</Label>
        <Input
          id="prompt-input"
          autoFocus
          value={valore}
          placeholder={placeholder}
          maxLength={60}
          onChange={(e) => setValore(e.target.value)}
        />
      </div>
      {children}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        <Button type="submit" disabled={!valido}>
          {conferma}
        </Button>
      </DialogFooter>
    </form>
  );
}
