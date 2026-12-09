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
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">{kicker}</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight md:text-3xl">{titolo}</h1>
        {descrizione && <p className="mt-1.5 text-sm text-muted-foreground">{descrizione}</p>}
      </div>
      {azioni && <div className="flex flex-wrap gap-2">{azioni}</div>}
    </div>
  );
}

/** Placeholder mostrato finché lo stato non è stato letto da LocalStorage. */
export function ViewSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Caricamento">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-white/5" />
      <div className="h-40 animate-pulse rounded-xl bg-white/5" />
      <div className="h-24 animate-pulse rounded-xl bg-white/5" />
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
    <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 bg-card/40 px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-primary/10 text-primary">{icona}</div>
      <h3 className="font-bold">{titolo}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{testo}</p>
      {azione && <div className="mt-4">{azione}</div>}
    </div>
  );
}
