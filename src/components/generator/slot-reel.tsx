"use client";

import { memo, useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Zap } from "lucide-react";
import { pickUniforme, titoloGenerico } from "@/lib/chaos-engine";
import { GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import type { Imprevisto } from "@/types";

const TICK_MS = 85;

/**
 * Rullo della "slot": mentre `attivo` è true mostra titoli casuali del mazzo.
 * Ha uno stato proprio, così durante l'estrazione si ridisegna solo il rullo
 * e non l'intera schermata del Generatore.
 */
export const SlotReel = memo(function SlotReel({ attivo, pool }: { attivo: boolean; pool: readonly Imprevisto[] }) {
  const [voce, setVoce] = useState<{ imp: Imprevisto; n: number } | null>(null);

  useEffect(() => {
    if (!attivo || pool.length === 0) return;
    let n = 0;
    const gira = () => setVoce({ imp: pickUniforme(pool), n: n++ });
    const primo = setTimeout(gira, 0);
    const id = setInterval(gira, TICK_MS);
    return () => {
      clearTimeout(primo);
      clearInterval(id);
    };
  }, [attivo, pool]);

  const mostra = attivo && voce;

  return (
    <div
      className={cn(
        "stage relative mb-7 flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border border-border transition-[border-color,box-shadow] duration-300",
        attivo && "border-primary/40 shadow-[0_0_80px_-30px_var(--color-volt)]",
      )}
      // Il rullo cambia ogni 85 ms: niente annunci ai lettori di schermo, solo lo stato.
      aria-busy={attivo}
    >
      {/* Linea di metà campo e cerchio centrale, appena accennati */}
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.04]" aria-hidden />
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#0d0f15] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0a0b0f] to-transparent" />
      <AnimatePresence mode="popLayout" initial={false}>
        {mostra ? (
          <m.div
            key={voce.n}
            aria-hidden
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            transition={{ duration: 0.08 }}
            className="px-6 text-center will-change-transform"
          >
            <p className={cn("eyebrow", GRAVITA_META[voce.imp.gravita].testo)}>
              {voce.imp.categoria}
            </p>
            <p className="display mt-2 text-4xl italic sm:text-5xl">{titoloGenerico(voce.imp.titolo)}</p>
          </m.div>
        ) : (
          <m.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="relative flex flex-col items-center gap-3 px-6 text-center text-muted-foreground"
          >
            <span className="grid size-12 place-items-center rounded-full bg-primary/10 ring-1 ring-primary/30 shadow-[0_0_40px_-8px_var(--color-volt)]">
              <Zap className="size-5 fill-primary text-primary" aria-hidden />
            </span>
            <p className="max-w-xs text-sm">{attivo ? "Estrazione in corso…" : "Premi il pulsante per estrarre il prossimo imprevisto."}</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
});
