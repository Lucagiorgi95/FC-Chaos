import { ArrowLeftRight, Banknote, FileSignature, type LucideIcon } from "lucide-react";
import type { TipoVincolo, VincoloDescritto } from "@/lib/societa";
import { cn } from "@/lib/utils";

const ICONA: Record<TipoVincolo, LucideIcon> = {
  transfers: ArrowLeftRight,
  salary: Banknote,
  renewals: FileSignature,
};

/** Vincoli di gioco di un presidente, con icona: rossa se è un limite, verde se è libero o un vantaggio. */
export function ListaVincoli({ vincoli, compatta, className }: { vincoli: VincoloDescritto[]; compatta?: boolean; className?: string }) {
  return (
    <ul className={cn("grid gap-2", className)} aria-label="Vincoli di gioco">
      {vincoli.map((v) => {
        const Icona = ICONA[v.tipo];
        return (
          <li
            key={v.tipo}
            className={cn(
              "flex items-start gap-2.5 rounded-lg border border-border bg-white/[0.02]",
              compatta ? "px-2.5 py-2" : "px-4 py-3",
            )}
          >
            <Icona
              className={cn("mt-0.5 size-4 shrink-0", v.restrittivo ? "text-[#ff7a86]" : "text-emerald-300")}
              aria-hidden
            />
            <p className="min-w-0 text-[13px] leading-snug">
              <span className="font-semibold">{v.titolo}.</span>{" "}
              <span className="text-muted-foreground">{v.testo}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
