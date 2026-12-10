import { cn } from "@/lib/utils";
import { CATEGORIA_META, GRAVITA_META, RUOLO_META } from "@/lib/ui-meta";
import type { Categoria, Gravita, Ruolo } from "@/types";

export function GravitaBadge({ gravita, className }: { gravita: Gravita; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em]",
        GRAVITA_META[gravita].badge,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", GRAVITA_META[gravita].barra)} aria-hidden />
      {GRAVITA_META[gravita].etichetta}
    </span>
  );
}

export function CategoriaBadge({ categoria, className }: { categoria: Categoria; className?: string }) {
  const Icona = CATEGORIA_META[categoria].icona;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-white/[0.08]",
        className,
      )}
    >
      <Icona className="size-3" aria-hidden />
      {categoria}
    </span>
  );
}

export function RuoloBadge({ ruolo }: { ruolo: Ruolo }) {
  return (
    <span
      title={RUOLO_META[ruolo].nome}
      className={cn(
        "display inline-flex w-11 justify-center rounded-md py-1 text-[13px] tracking-wider ring-1 ring-inset",
        RUOLO_META[ruolo].classe,
      )}
    >
      {ruolo}
    </span>
  );
}
