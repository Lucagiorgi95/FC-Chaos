"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (v: T) => void;
  opzioni: readonly { valore: T; label: ReactNode; classeAttiva?: string }[];
  ariaLabel: string;
  className?: string;
}

/** Gruppo di pulsanti a scelta singola (radio group accessibile). */
export function Segmented<T extends string>({ value, onChange, opzioni, ariaLabel, className }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-white/[0.02] p-1", className)}>
      {opzioni.map((o) => {
        const attivo = o.valore === value;
        return (
          <button
            key={o.valore}
            type="button"
            role="radio"
            aria-checked={attivo}
            onClick={() => onChange(o.valore)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
              attivo
                ? (o.classeAttiva ?? "bg-white/[0.09] text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_2px_rgb(0_0_0/0.5)] [&_svg]:text-primary")
                : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
