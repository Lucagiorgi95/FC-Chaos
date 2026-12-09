import { Fragment } from "react";
import { isTagGiocatore, tokenizza } from "@/lib/chaos-engine";
import { cn } from "@/lib/utils";
import type { Segmento, Tag } from "@/types";

function classeTag(tag: Tag) {
  return isTagGiocatore(tag)
    ? "bg-primary/15 text-primary ring-primary/30"
    : "bg-amber-500/15 text-amber-300 ring-amber-500/30";
}

/** Descrizione "grezza" con i tag evidenziati come chip. */
export function DescrizioneConTag({ testo, className }: { testo: string; className?: string }) {
  return (
    <span className={className}>
      {tokenizza(testo).map((t, i) =>
        t.tipo === "testo" ? (
          <Fragment key={i}>{t.valore}</Fragment>
        ) : (
          <span
            key={i}
            className={cn("rounded px-1 py-px font-mono text-[0.85em] font-semibold ring-1 ring-inset", classeTag(t.tag))}
          >
            {`{${t.tag}}`}
          </span>
        ),
      )}
    </span>
  );
}

/** Testo risolto: i valori prodotti dai tag sono evidenziati. */
export function TestoRisolto({ segmenti, className }: { segmenti: readonly Segmento[]; className?: string }) {
  return (
    <span className={className}>
      {segmenti.map((s, i) =>
        s.tipo === "testo" ? (
          <Fragment key={i}>{s.valore}</Fragment>
        ) : (
          <mark
            key={i}
            data-tag={s.tag}
            title={`{${s.tag}}`}
            className={cn(
              "rounded-md px-1.5 py-0.5 font-bold ring-1 ring-inset box-decoration-clone",
              classeTag(s.tag),
            )}
          >
            {s.valore}
          </mark>
        ),
      )}
    </span>
  );
}
