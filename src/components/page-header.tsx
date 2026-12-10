import type { ReactNode } from "react";

export function PageHeader({
  kicker,
  titolo,
  descrizione,
  azioni,
}: {
  kicker: string;
  titolo: string;
  descrizione?: ReactNode;
  azioni?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 flex-1">
        <p className="eyebrow inline-flex items-center gap-2 text-primary">
          <span className="size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--color-volt)]" aria-hidden />
          {kicker}
        </p>
        <h1 className="display mt-2.5 text-[2.6rem] italic md:text-5xl">{titolo}</h1>
        {descrizione && <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{descrizione}</p>}
      </div>
      {azioni && <div className="flex shrink-0 flex-wrap gap-2 lg:justify-end">{azioni}</div>}
    </div>
  );
}

/** Placeholder mostrato finché lo stato non è stato letto da LocalStorage. */
export function ViewSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Caricamento">
      <div className="h-3 w-28 animate-pulse rounded bg-white/5" />
      <div className="h-11 w-64 animate-pulse rounded-lg bg-white/5" />
      <div className="h-44 animate-pulse rounded-2xl bg-white/[0.04]" />
      <div className="h-24 animate-pulse rounded-2xl bg-white/[0.04]" />
    </div>
  );
}

export function EmptyState({
  icona,
  titolo,
  testo,
  azione,
}: {
  icona: ReactNode;
  titolo: string;
  testo: ReactNode;
  azione?: ReactNode;
}) {
  return (
    <div className="stage flex flex-col items-center rounded-2xl border border-border px-6 py-14 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/25">{icona}</div>
      <h3 className="display text-2xl italic">{titolo}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{testo}</p>
      {azione && <div className="mt-4">{azione}</div>}
    </div>
  );
}
