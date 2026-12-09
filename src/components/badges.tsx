import { cn } from "@/lib/utils";
import { CATEGORIA_META, GRAVITA_META, RUOLO_META } from "@/lib/ui-meta";
import type { Categoria, Gravita, Ruolo } from "@/types";

export function GravitaBadge({ gravita, className }: { gravita: Gravita; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider",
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
        "inline-flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-white/10",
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
        "inline-flex w-10 justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold",
        RUOLO_META[ruolo].classe,
      )}
    >
      {ruolo}
    </span>
  );
}
