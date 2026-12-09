"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Dices, Info, Siren, Users, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { BreakingNewsCard } from "@/components/generator/breaking-news-card";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import {
  filtraPerCategoria,
  generaImprevisto,
  pickUniforme,
  probabilitaGravita,
  risorteggiaGiocatori,
} from "@/lib/chaos-engine";
import { CATEGORIA_META, GRAVITA_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import { CATEGORIE, GRAVITA, type FiltroCategoria, type Imprevisto, type ImprevistoRisolto } from "@/types";

type Fase = "attesa" | "estrazione" | "rivelato";

const DURATA_ROLL_MS = 1600;
const TICK_MS = 85;

export function GeneratorView({ durataRollMs = DURATA_ROLL_MS }: { durataRollMs?: number }) {
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const carriera = useCarrieraAttiva();
  const riduci = useReducedMotion();

  const [filtro, setFiltro] = useState<FiltroCategoria>("Tutte");
  const [fase, setFase] = useState<Fase>("attesa");
  const [risultato, setRisultato] = useState<ImprevistoRisolto | null>(null);
  const [versione, setVersione] = useState(0);
  const [inRullo, setInRullo] = useState<{ imp: Imprevisto; n: number } | null>(null);
  const [estrazioneN, setEstrazioneN] = useState(0);
  const router = useRouter();
  const timers = useRef<{ tick?: ReturnType<typeof setInterval>; fine?: ReturnType<typeof setTimeout> }>({});

  const pool = useMemo(() => filtraPerCategoria(imprevisti, filtro), [imprevisti, filtro]);
  const prob = useMemo(() => probabilitaGravita(pool), [pool]);

  const fermaTimer = () => {
    clearInterval(timers.current.tick);
    clearTimeout(timers.current.fine);
  };
  useEffect(() => fermaTimer, []);

  // Se l'imprevisto mostrato viene eliminato dal catalogo, si torna in attesa.
  const risultatoValido = risultato && imprevisti.some((i) => i.id === risultato.imprevisto.id);

  const genera = () => {
    const r = generaImprevisto(imprevisti, carriera.rosa, filtro);
    if (!r) return;
    fermaTimer();
    setRisultato(null);
    setFase("estrazione");
    const durata = riduci ? Math.min(durataRollMs, 250) : durataRollMs;
    let n = 0;
    const gira = () => setInRullo({ imp: pickUniforme(pool), n: n++ });
    gira();
    timers.current.tick = setInterval(gira, TICK_MS);
    timers.current.fine = setTimeout(() => {
      clearInterval(timers.current.tick);
      setInRullo(null);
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
              <motion.div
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
          {/* Slot */}
          <div
            className={cn(
              "pitch-glow relative mb-6 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10",
              inCorso && "border-primary/40",
            )}
            aria-live="polite"
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#090d16] to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#090d16] to-transparent" />
            <AnimatePresence mode="popLayout" initial={false}>
              {inCorso && inRullo ? (
                <motion.div
                  key={inRullo.n}
                  initial={{ y: 40, opacity: 0, filter: "blur(4px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -40, opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.08 }}
                  className="px-6 text-center"
                >
                  <p className={cn("text-xs font-black uppercase tracking-[0.2em]", GRAVITA_META[inRullo.imp.gravita].testo)}>
                    {inRullo.imp.categoria}
                  </p>
                  <p className="mt-1 text-xl font-black uppercase italic tracking-tight sm:text-2xl">{inRullo.imp.titolo}</p>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center gap-2 px-6 text-center text-muted-foreground"
                >
                  <Zap className="size-8 text-primary" aria-hidden />
                  <p className="text-sm">Premi il pulsante per estrarre il prossimo imprevisto.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div whileTap={{ scale: 0.97 }} className="w-full sm:w-auto">
            <Button
              size="lg"
              onClick={genera}
              disabled={inCorso || pool.length === 0}
              className="h-14 w-full gap-3 rounded-xl px-10 text-base font-black uppercase tracking-wider shadow-[0_0_40px_-8px_rgb(16_185_129/0.7)] sm:w-auto"
            >
              <Dices className={cn("size-5", inCorso && "animate-spin")} />
              {inCorso ? "Estrazione…" : "Genera imprevisto"}
            </Button>
          </motion.div>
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
