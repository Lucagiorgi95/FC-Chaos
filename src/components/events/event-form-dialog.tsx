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
import { Switch } from "@/components/ui/switch";
import { Link2 } from "lucide-react";
import { Segmented } from "@/components/segmented";
import { DescrizioneConTag } from "@/components/tag-text";
import { limitaPartite } from "@/lib/chaos-engine";
import { GRAVITA_META, TAG_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import {
  CATEGORIE,
  GRAVITA,
  TAGS,
  type Attivazione,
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
  /** Catalogo, per scegliere il seguito della catena. */
  catalogo?: readonly Imprevisto[];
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

function EventForm({ onOpenChange, imprevisto, catalogo = [], onSalva }: Props) {
  const [titolo, setTitolo] = useState(imprevisto?.titolo ?? "");
  const [descrizione, setDescrizione] = useState(imprevisto?.descrizione ?? "");
  const [categoria, setCategoria] = useState<Categoria>(imprevisto?.categoria ?? "Partita & Spogliatoio");
  const [gravita, setGravita] = useState<Gravita>(imprevisto?.gravita ?? "Bassa");
  const [seguitoId, setSeguitoId] = useState(imprevisto?.seguito?.imprevistoId ?? "");
  const [attivazione, setAttivazione] = useState<Attivazione>(imprevisto?.seguito?.attivazione ?? "completamento");
  const [probabilita, setProbabilita] = useState(String(imprevisto?.seguito?.probabilita ?? 50));
  const [soloSeguito, setSoloSeguito] = useState(imprevisto?.soloSeguito ?? false);
  const candidati = catalogo.filter((i) => i.id !== imprevisto?.id);
  const probN = Number(probabilita);
  const probValida = Number.isInteger(probN) && probN >= 1 && probN <= 100;
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const valido = titolo.trim().length > 0 && descrizione.trim().length > 0 && (!seguitoId || probValida);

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
        onSalva({
          titolo: titolo.trim(),
          descrizione: descrizione.trim(),
          categoria,
          gravita,
          seguito: seguitoId ? { imprevistoId: seguitoId, attivazione, probabilita: probN } : undefined,
          soloSeguito: soloSeguito || undefined,
        });
        onOpenChange(false);
      }}
    >
      <DialogHeader>
        <DialogTitle>{imprevisto ? "Modifica imprevisto" : "Nuovo imprevisto"}</DialogTitle>
        <DialogDescription>Usa i tag dinamici, anche nel titolo: verranno sostituiti al momento dell&apos;estrazione.</DialogDescription>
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
          placeholder="Es. {GIOCATORE} si presenta in ritardo: salta la prossima partita."
          onChange={(e) => setDescrizione(e.target.value)}
        />
        {descrizione.trim() && (
          <p className="rounded-lg bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-muted-foreground">
            <span className="mr-1.5 text-[10px] font-bold uppercase tracking-widest text-primary">Anteprima</span>
            <DescrizioneConTag testo={limitaPartite(descrizione, categoria)} />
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

      <fieldset className="grid gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-3">
        <legend className="flex items-center gap-1.5 px-1 text-sm font-medium">
          <Link2 className="size-4 text-primary" aria-hidden /> Catena di eventi
        </legend>
        <div className="grid gap-2">
          <Label htmlFor="ef-seguito">Seguito</Label>
          <select
            id="ef-seguito"
            value={seguitoId}
            onChange={(e) => setSeguitoId(e.target.value)}
            className="h-9 rounded-lg border border-input bg-input/30 px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Nessuno</option>
            {candidati.map((i) => (
              <option key={i.id} value={i.id}>
                {i.titolo} ({i.gravita})
              </option>
            ))}
          </select>
        </div>
        {seguitoId && (
          <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
            <div className="grid gap-2">
              <Label>Si attiva quando il vincolo è…</Label>
              <Segmented
                ariaLabel="Attivazione del seguito"
                value={attivazione}
                onChange={setAttivazione}
                opzioni={[
                  { valore: "accettazione", label: "Accettato" },
                  { valore: "completamento", label: "Completato" },
                ]}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ef-prob">Probabilità %</Label>
              <Input
                id="ef-prob"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={probabilita}
                aria-invalid={!probValida}
                onChange={(e) => setProbabilita(e.target.value)}
              />
            </div>
          </div>
        )}
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>
            Solo come seguito
            <span className="block text-xs text-muted-foreground">
              Non esce mai a caso: arriva solo quando un altro imprevisto lo attiva.
            </span>
          </span>
          <Switch checked={soloSeguito} onCheckedChange={setSoloSeguito} aria-label="Solo come seguito" />
        </label>
        <p className="text-xs text-muted-foreground">
          Il seguito usa gli stessi giocatori dell&apos;imprevisto che lo ha generato, se sono ancora in rosa.
        </p>
      </fieldset>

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
