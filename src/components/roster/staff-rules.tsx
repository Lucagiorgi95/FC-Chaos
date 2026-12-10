"use client";

import { Binoculars, Dumbbell, Star, type LucideIcon } from "lucide-react";
import { Segmented } from "@/components/segmented";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { campionatoDi, fasciaStelle, RUOLI_STAFF, type RuoloStaff } from "@/lib/staff";
import { CAMPIONATI } from "@/types";

const ICONA: Record<RuoloStaff, LucideIcon> = { Osservatori: Binoculars, Preparatori: Dumbbell };

/** "1 stella", "2 stelle"… */
function stelle(n: number) {
  return `${n} ${n === 1 ? "stella" : "stelle"}`;
}

/** n stelle piene affiancate (solo decorative: il testo è nell'aria-label del contenitore). */
function GruppoStelle({ n }: { n: number }) {
  return (
    <span className="flex gap-px" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <Star key={i} className="size-3.5 fill-primary text-primary" />
      ))}
    </span>
  );
}

/** Regola dello staff: le stelle di osservatori e preparatori dipendono dal campionato. */
export function StaffRules() {
  const carriera = useCarrieraAttiva();
  const campionato = campionatoDi(carriera);
  const { min, max } = fasciaStelle(campionato);

  return (
    <section aria-labelledby="regole-staff" className="surface mb-6 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="regole-staff" className="eyebrow text-primary">
            Regole staff
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            In {campionato} osservatori e preparatori possono avere da {stelle(min)} a {stelle(max)}, non di più.
          </p>
        </div>
        <Segmented
          ariaLabel="Campionato"
          value={campionato}
          onChange={(c) => useChaosStore.getState().impostaCampionato(c)}
          opzioni={CAMPIONATI.map((c) => ({ valore: c, label: c }))}
        />
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {RUOLI_STAFF.map((ruolo) => {
          const Icona = ICONA[ruolo];
          return (
            <li key={ruolo} className="flex items-center gap-3 rounded-xl border border-border bg-white/[0.02] px-4 py-3">
              <Icona className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <p className="min-w-0 flex-1 text-[15px] font-semibold">{ruolo}</p>
              <span
                className="flex shrink-0 items-center gap-1.5"
                role="img"
                aria-label={`${ruolo}: ${stelle(min)} – ${stelle(max)}`}
              >
                <GruppoStelle n={min} />
                <span className="text-muted-foreground" aria-hidden>
                  –
                </span>
                <GruppoStelle n={max} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
