"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Dices, Info, Siren, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { BreakingNewsCard } from "@/components/generator/breaking-news-card";
import { SlotReel } from "@/components/generator/slot-reel";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import {
  filtraPerCategoria,
  generaImprevisto,
  probabilitaGravita,
  risorteggiaGiocatori,
} from "@/lib/chaos-engine";
import { CATEGORIA_META, GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import { CATEGORIE, GRAVITA, type FiltroCategoria, type ImprevistoRisolto } from "@/types";

type Fase = "attesa" | "estrazione" | "rivelato";

const DURATA_ROLL_MS = 1600;
export function GeneratorView({ durataRollMs = DURATA_ROLL_MS }: { durataRollMs?: number }) {
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const carriera = useCarrieraAttiva();
  const riduci = useReducedMotion();

  const [filtro, setFiltro] = useState<FiltroCategoria>("Tutte");
  const [fase, setFase] = useState<Fase>("attesa");
  const [risultato, setRisultato] = useState<ImprevistoRisolto | null>(null);
  const [versione, setVersione] = useState(0);
  const [estrazioneN, setEstrazioneN] = useState(0);
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pool = useMemo(() => filtraPerCategoria(imprevisti, filtro), [imprevisti, filtro]);
  const prob = useMemo(() => probabilitaGravita(pool), [pool]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Se l'imprevisto mostrato viene eliminato dal catalogo, si torna in attesa.
  const risultatoValido = risultato && imprevisti.some((i) => i.id === risultato.imprevisto.id);

  const genera = () => {
    const r = generaImprevisto(imprevisti, carriera.rosa, filtro);
    if (!r) return;
    clearTimeout(timer.current);
    setRisultato(null);
    setFase("estrazione");
    const durata = riduci ? Math.min(durataRollMs, 250) : durataRollMs;
    timer.current = setTimeout(() => {
      setRisultato(r);
      setVersione(0);
      setEstrazioneN((k) => k + 1);
      setFase("rivelato");
    }, durata);
  };

  const risorteggia = () => {
    if (!risultato) return;
    setRisultato(risorteggiaGiocatori(risultato, carriera.rosa));
    setVersione((v) => v + 1);
  };

  const accetta = () => {
    if (!risultato) return;
    useChaosStore.getState().accettaImprevisto(risultato);
    toast.success("Vincolo aggiunto allo storico", {
      description: risultato.imprevisto.titolo,
      action: { label: "Vedi", onClick: () => router.push("/storico") },
    });
    setRisultato(null);
    setFase("attesa");
  };

  const scarta = () => {
    setRisultato(null);
    setFase("attesa");
  };

  if (imprevisti.length === 0) {
    return (
      <>
        <PageHeader kicker={carriera.nome} titolo="Generatore" />
        <EmptyState
          icona={<Siren className="size-5" />}
          titolo="Catalogo vuoto"
          testo="Crea almeno un imprevisto (o ripristina gli esempi) per iniziare a generare caos."
          azione={
            <Button render={<Link href="/imprevisti" />} nativeButton={false}>
              Vai agli imprevisti
            </Button>
          }
        />
      </>
    );
  }

  const inCorso = fase === "estrazione";

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="Generatore"
        descrizione="Scegli una categoria e lascia decidere al caos. La gravità non si sceglie: più è grave, più è rara."
      />

      <section aria-label="Filtro categoria" className="mb-4">
        <Segmented
          ariaLabel="Categoria"
          value={filtro}
          onChange={(v) => {
            setFiltro(v);
            if (fase === "rivelato") scarta();
          }}
          opzioni={[
            { valore: "Tutte" as const, label: "Tutte" },
            ...CATEGORIE.map((c) => {
              const Icona = CATEGORIA_META[c].icona;
              return {
                valore: c,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Icona className="size-3.5" aria-hidden />
                    {CATEGORIA_META[c].breve}
                  </span>
                ),
              };
            }),
          ]}
        />
      </section>

      {/* Probabilità effettive (solo informative) */}
      <section aria-label="Probabilità di gravità" className="mb-6 rounded-xl border border-white/5 bg-card p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span>Probabilità di gravità</span>
          <span>{pool.length} imprevisti nel mazzo</span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-white/5">
          {GRAVITA.map((g) =>
            prob[g] > 0 ? (
              <m.div
                key={g}
                className={GRAVITA_META[g].barra}
                initial={false}
                animate={{ width: `${prob[g] * 100}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 30 }}
              />
            ) : null,
          )}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {GRAVITA.map((g) => (
            <li key={g} className={cn("tabular-nums", prob[g] > 0 ? GRAVITA_META[g].testo : "text-muted-foreground/50 line-through")}>
              {g} {Math.round(prob[g] * 100)}%
            </li>
          ))}
        </ul>
      </section>

      {carriera.rosa.length === 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
          <Users className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            La rosa di questa carriera è vuota: i tag giocatore non potranno essere risolti.{" "}
            <Link href="/rosa" className="font-semibold underline underline-offset-2">
              Aggiungi giocatori
            </Link>
          </span>
        </p>
      )}

      {(fase !== "rivelato" || !risultatoValido) && (
        <div className="flex flex-col items-center">
          <SlotReel attivo={inCorso} pool={pool} />

          <m.div whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
            <Button
              size="lg"
              onClick={genera}
              disabled={inCorso || pool.length === 0}
              className="h-14 w-full gap-3 rounded-xl px-10 text-base font-black uppercase tracking-wider shadow-[0_0_40px_-8px_rgb(16_185_129/0.7)] sm:w-auto"
            >
              <Dices className={cn("size-5", inCorso && "animate-spin")} />
              {inCorso ? "Estrazione…" : "Genera imprevisto"}
            </Button>
          </m.div>
          {pool.length === 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Info className="size-4" aria-hidden /> Nessun imprevisto in questa categoria.
            </p>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {fase === "rivelato" && risultato && risultatoValido && (
          <BreakingNewsCard
            key={estrazioneN}
            risultato={risultato}
            versione={versione}
            onRisorteggia={risorteggia}
            onAccetta={accetta}
            onScarta={scarta}
          />
        )}
      </AnimatePresence>
    </>
  );
}
