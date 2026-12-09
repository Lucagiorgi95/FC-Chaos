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
    <div role="radiogroup" aria-label={ariaLabel} className={cn("flex flex-wrap gap-1.5", className)}>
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
              "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              attivo
                ? (o.classeAttiva ?? "border-primary/50 bg-primary/15 text-primary")
                : "border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/10 hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
