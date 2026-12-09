"use client";

import { useRef, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { Segmented } from "@/components/segmented";
import { DescrizioneConTag } from "@/components/tag-text";
import { GRAVITA_META, TAG_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import {
  CATEGORIE,
  GRAVITA,
  TAGS,
  type Categoria,
  type Gravita,
  type Imprevisto,
  type NuovoImprevisto,
  type Tag,
} from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imprevisto?: Imprevisto | null;
  onSalva: (dati: NuovoImprevisto) => void;
}

export function EventFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        {props.open && <EventForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

/** Inserisce `inserto` nella posizione del cursore; restituisce testo e nuovo cursore. */
export function inserisciAlCursore(testo: string, inserto: string, inizio: number, fine: number) {
  const prima = testo.slice(0, inizio);
  const dopo = testo.slice(fine);
  const spazioPrima = prima.length > 0 && !/\s$/.test(prima) ? " " : "";
  const spazioDopo = dopo.length > 0 && !/^[\s.,;:!?']/.test(dopo) ? " " : "";
  const nuovo = `${prima}${spazioPrima}${inserto}${spazioDopo}${dopo}`;
  return { testo: nuovo, cursore: prima.length + spazioPrima.length + inserto.length };
}

export function EventForm({ onOpenChange, imprevisto, onSalva }: Props) {
  const [titolo, setTitolo] = useState(imprevisto?.titolo ?? "");
  const [descrizione, setDescrizione] = useState(imprevisto?.descrizione ?? "");
  const [categoria, setCategoria] = useState<Categoria>(imprevisto?.categoria ?? "Pre-Partita");
  const [gravita, setGravita] = useState<Gravita>(imprevisto?.gravita ?? "Bassa");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const valido = titolo.trim().length > 0 && descrizione.trim().length > 0;

  const inserisciTag = (tag: Tag) => {
    const el = areaRef.current;
    const inizio = el?.selectionStart ?? descrizione.length;
    const fine = el?.selectionEnd ?? descrizione.length;
    const { testo, cursore } = inserisciAlCursore(descrizione, `{${tag}}`, inizio, fine);
    setDescrizione(testo);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursore, cursore);
    });
  };

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valido) return;
        onSalva({ titolo: titolo.trim(), descrizione: descrizione.trim(), categoria, gravita });
        onOpenChange(false);
      }}
    >
      <DialogHeader>
        <DialogTitle>{imprevisto ? "Modifica imprevisto" : "Nuovo imprevisto"}</DialogTitle>
        <DialogDescription>Usa i tag dinamici: verranno sostituiti al momento dell&apos;estrazione.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <Label htmlFor="ef-titolo">Titolo</Label>
        <Input
          id="ef-titolo"
          autoFocus
          maxLength={60}
          value={titolo}
          placeholder="Es. Rissa al centro sportivo"
          onChange={(e) => setTitolo(e.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="ef-descrizione">Descrizione</Label>
        <div className="flex flex-wrap gap-1.5" role="toolbar" aria-label="Inserisci tag">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              title={TAG_META[tag].descrizione}
              onClick={() => inserisciTag(tag)}
              className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
            >
              + {`{${tag}}`}
            </button>
          ))}
        </div>
        <Textarea
          id="ef-descrizione"
          ref={areaRef}
          rows={4}
          maxLength={400}
          value={descrizione}
          placeholder="Es. {GIOCATORE} si presenta in ritardo: fuori per {PARTITE} partite."
          onChange={(e) => setDescrizione(e.target.value)}
        />
        {descrizione.trim() && (
          <p className="rounded-lg bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-muted-foreground">
            <span className="mr-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">Anteprima</span>
            <DescrizioneConTag testo={descrizione} />
          </p>
        )}
      </div>

      <div className="grid gap-2">
        <Label>Categoria</Label>
        <Segmented
          ariaLabel="Categoria"
          value={categoria}
          onChange={setCategoria}
          opzioni={CATEGORIE.map((c) => ({ valore: c, label: c }))}
        />
      </div>

      <div className="grid gap-2">
        <Label>Gravità</Label>
        <Segmented
          ariaLabel="Gravità"
          value={gravita}
          onChange={setGravita}
          opzioni={GRAVITA.map((g) => ({
            valore: g,
            label: g,
            classeAttiva: cn("border-transparent", GRAVITA_META[g].badge),
          }))}
        />
        <p className="text-xs text-muted-foreground">
          La gravità determina la rarità: Bassa 65% · Media 27% · Catastrofica 8%.
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        <Button type="submit" disabled={!valido}>
          {imprevisto ? "Salva modifiche" : "Crea imprevisto"}
        </Button>
      </DialogFooter>
    </form>
  );
}
