"use client";

import { Fragment } from "react";
import { m, useReducedMotion } from "framer-motion";
import { AlertTriangle, Check, Link2, Shuffle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoriaBadge, GravitaBadge } from "@/components/badges";
import { isTagGiocatore } from "@/lib/chaos-engine";
import { GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import type { ImprevistoRisolto } from "@/types";

interface Props {
  risultato: ImprevistoRisolto;
  /** Incrementato a ogni risorteggio: fa ripartire l'animazione dei nomi. */
  versione: number;
  onRisorteggia: () => void;
  onAccetta: () => void;
  onScarta: () => void;
}

const ETICHETTA_TICKER = {
  Bassa: "Ultim'ora",
  Media: "Breaking News",
  Catastrofica: "Edizione straordinaria",
} as const;

export function BreakingNewsCard({ risultato, versione, onRisorteggia, onAccetta, onScarta }: Props) {
  const { imprevisto, segmenti, avvisi, haTagGiocatore, origine } = risultato;
  const meta = GRAVITA_META[imprevisto.gravita];
  const catastrofica = imprevisto.gravita === "Catastrofica";
  const riduci = useReducedMotion();

  return (
    <m.article
      aria-live="polite"
      aria-label={`Imprevisto: ${imprevisto.titolo}`}
      initial={riduci ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96, rotateX: 12 }}
      animate={
        riduci
          ? { opacity: 1 }
          : catastrofica
            ? { opacity: 1, y: 0, scale: 1, rotateX: 0, x: [0, -8, 8, -6, 6, -3, 3, 0] }
            : { opacity: 1, y: 0, scale: 1, rotateX: 0 }
      }
      exit={{ opacity: 0, y: -12, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, x: { duration: 0.5, delay: 0.25 } }}
      className={cn("overflow-hidden rounded-2xl border-2 bg-card", meta.bordo, meta.glow)}
    >
      {/* Ticker */}
      <div className={cn("relative flex items-center overflow-hidden text-xs font-black uppercase tracking-[0.18em]", meta.barra)}>
        <span className="z-10 flex shrink-0 items-center gap-2 bg-black/25 px-3 py-2 text-white">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          {ETICHETTA_TICKER[imprevisto.gravita]}
        </span>
        <div className="relative flex-1 overflow-hidden py-2 text-black/80">
          <m.div
            className="flex w-max gap-8 whitespace-nowrap pl-4"
            animate={riduci ? undefined : { x: ["0%", "-50%"] }}
            transition={{ duration: 14, ease: "linear", repeat: Infinity }}
            aria-hidden
          >
            {[0, 1].map((k) => (
              <Fragment key={k}>
                <span>{imprevisto.categoria}</span>
                <span>•</span>
                <span>Gravità {imprevisto.gravita}</span>
                <span>•</span>
                <span>{imprevisto.titolo}</span>
                <span>•</span>
                <span>FC Chaos Sport</span>
                <span>•</span>
              </Fragment>
            ))}
          </m.div>
        </div>
      </div>

      <div className="broadcast-stripes relative p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <GravitaBadge gravita={imprevisto.gravita} />
          <CategoriaBadge categoria={imprevisto.categoria} />
          {origine && (
            <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/15 px-2 py-0.5 text-[11px] font-semibold text-violet-300 ring-1 ring-violet-500/30">
              <Link2 className="size-3" aria-hidden /> Conseguenza di «{origine.titolo}»
            </span>
          )}
        </div>

        <h2 className="text-2xl font-black uppercase italic leading-tight tracking-tight sm:text-3xl">
          {imprevisto.titolo}
        </h2>

        <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
          {segmenti.map((s, i) =>
            s.tipo === "testo" ? (
              <Fragment key={i}>{s.valore}</Fragment>
            ) : (
              <m.mark
                key={`${i}-${versione}`}
                data-tag={s.tag}
                title={`{${s.tag}}`}
                initial={riduci ? false : { opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: riduci ? 0 : 0.15 + i * 0.05, type: "spring", stiffness: 400, damping: 20 }}
                className={cn(
                  "inline-block rounded-md px-1.5 py-0.5 font-extrabold ring-1 ring-inset",
                  isTagGiocatore(s.tag)
                    ? "bg-primary/20 text-emerald-300 ring-primary/40"
                    : "bg-amber-500/20 text-amber-300 ring-amber-500/40",
                )}
              >
                {s.valore}
              </m.mark>
            ),
          )}
        </p>

        {avvisi.length > 0 && (
          <ul className="mt-4 space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
            {avvisi.map((a) => (
              <li key={a} className="flex gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                {a}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t border-white/5 bg-black/20 p-4 sm:flex-row sm:items-center">
        {haTagGiocatore && (
          <Button variant="outline" size="lg" onClick={onRisorteggia} className="sm:mr-auto">
            <Shuffle /> Risorteggia giocatore
          </Button>
        )}
        <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
          <Button variant="ghost" size="lg" onClick={onScarta}>
            <X /> Scarta
          </Button>
          <Button size="lg" onClick={onAccetta} className="font-bold">
            <Check /> Accetta imprevisto
          </Button>
        </div>
      </div>
    </m.article>
  );
}
