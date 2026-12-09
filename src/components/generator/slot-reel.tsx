"use client";

import { memo, useEffect, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Zap } from "lucide-react";
import { pickUniforme } from "@/lib/chaos-engine";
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
        "pitch-glow relative mb-6 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10",
        attivo && "border-primary/40",
      )}
      // Il rullo cambia ogni 85 ms: niente annunci ai lettori di schermo, solo lo stato.
      aria-busy={attivo}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#090d16] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#090d16] to-transparent" />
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
            <p className={cn("text-xs font-black uppercase tracking-[0.2em]", GRAVITA_META[voce.imp.gravita].testo)}>
              {voce.imp.categoria}
            </p>
            <p className="mt-1 text-xl font-black uppercase italic tracking-tight sm:text-2xl">{voce.imp.titolo}</p>
          </m.div>
        ) : (
          <m.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-2 px-6 text-center text-muted-foreground"
          >
            <Zap className="size-8 text-primary" aria-hidden />
            <p className="text-sm">{attivo ? "Estrazione in corso…" : "Premi il pulsante per estrarre il prossimo imprevisto."}</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
});
