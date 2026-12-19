"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Dices, Info, Link2, Siren, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { BreakingNewsCard } from "@/components/generator/breaking-news-card";
import { SlotReel } from "@/components/generator/slot-reel";
import { selezionaCarrieraAttiva, useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import {
  generaImprevisto,
  imprevistiInCorso,
  poolEstraibile,
  probabilitaGravita,
  risolviImprevisto,
  risorteggiaGiocatori,
  titoloGenerico,
} from "@/lib/chaos-engine";
import { CATEGORIA_META, GRAVITA_META } from "@/lib/ui-meta";
import { campionatoDi } from "@/lib/staff";
import { regoleCarriera } from "@/lib/societa";
import { cn } from "@/lib/utils";
import {
  CATEGORIE,
  GRAVITA,
  type ConseguenzaInArrivo,
  type FiltroCategoria,
  type ImprevistoRisolto,
} from "@/types";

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

  // Un imprevisto accettato non può ricapitare finché il suo vincolo è "In Corso".
  const inCorsoIds = useMemo(() => imprevistiInCorso(carriera.storico), [carriera.storico]);
  const pool = useMemo(() => poolEstraibile(imprevisti, filtro, inCorsoIds), [imprevisti, filtro, inCorsoIds]);
  const bloccati = useMemo(
    () => poolEstraibile(imprevisti, filtro).length - pool.length,
    [imprevisti, filtro, pool],
  );
  const titoli = useMemo(() => new Map(imprevisti.map((i) => [i.id, titoloGenerico(i.titolo)])), [imprevisti]);
  const prob = useMemo(() => probabilitaGravita(pool), [pool]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Se l'imprevisto mostrato viene eliminato dal catalogo, si torna in attesa.
  const risultatoValido = risultato && imprevisti.some((i) => i.id === risultato.imprevisto.id);

  const genera = () => {
    const r = generaImprevisto(
      imprevisti,
      carriera.rosa,
      filtro,
      Math.random,
      campionatoDi(carriera),
      inCorsoIds,
      regoleCarriera(carriera).tettoStipendio,
    );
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

  /** Rivela subito una conseguenza della coda, con i giocatori ereditati. */
  const rivelaConseguenza = (c: ConseguenzaInArrivo) => {
    const imp = imprevisti.find((i) => i.id === c.imprevistoId);
    if (!imp) return;
    clearTimeout(timer.current);
    setRisultato({
      ...risolviImprevisto(
        imp,
        carriera.rosa,
        Math.random,
        c.giocatori,
        campionatoDi(carriera),
        regoleCarriera(carriera).tettoStipendio,
      ),
      origine: { conseguenzaId: c.id, titolo: c.origineTitolo },
    });
    setVersione(0);
    setEstrazioneN((k) => k + 1);
    setFase("rivelato");
  };

  /** Nasconde la card senza effetti sui dati. */
  const chiudi = () => {
    setRisultato(null);
    setFase("attesa");
  };

  const accetta = () => {
    if (!risultato) return;
    const store = useChaosStore.getState();
    const prima = new Set(selezionaCarrieraAttiva(store).inArrivo.map((x) => x.id));
    store.accettaImprevisto(risultato);
    const nuova = selezionaCarrieraAttiva(useChaosStore.getState()).inArrivo.find((x) => !prima.has(x.id));
    toast.success("Vincolo aggiunto allo storico", {
      description: risultato.titolo,
      action: { label: "Vedi", onClick: () => router.push("/storico") },
    });
    if (nuova) {
      toast("Si è innescata una catena", {
        description: `«${titoli.get(nuova.imprevistoId) ?? "Conseguenza"}» è in arrivo.`,
      });
    }
    chiudi();
  };

  /** Scarta: se era una conseguenza della catena, esce dalla coda. */
  const scarta = () => {
    if (risultato?.origine) useChaosStore.getState().scartaConseguenza(risultato.origine.conseguenzaId);
    chiudi();
  };

  const inArrivo = carriera.inArrivo.filter((c) => titoli.has(c.imprevistoId));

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

      <section aria-label="Filtro categoria" className="mb-5">
        <Segmented
          ariaLabel="Categoria"
          value={filtro}
          onChange={(v) => {
            setFiltro(v);
            if (fase === "rivelato") chiudi();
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

      {/* Probabilità effettive (solo informative): tabellone a tre colonne + barra */}
      <section aria-label="Probabilità di gravità" className="surface mb-6 rounded-2xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow text-muted-foreground">Probabilità di gravità</span>
          <span className="eyebrow text-muted-foreground">
            <span className="text-foreground tabular-nums">{pool.length}</span> imprevisti nel mazzo
            {bloccati > 0 && <> · {bloccati} in corso</>}
          </span>
        </div>
        <ul className="mb-3 grid grid-cols-3 gap-2">
          {GRAVITA.map((g) => (
            <li
              key={g}
              className={cn("flex flex-col", prob[g] > 0 ? GRAVITA_META[g].testo : "text-muted-foreground/40")}
            >
              <span className="sr-only">
                {g} {Math.round(prob[g] * 100)}%
              </span>
              <span aria-hidden className={cn("display text-4xl tabular-nums sm:text-5xl", prob[g] === 0 && "line-through")}>
                {Math.round(prob[g] * 100)}
                <span className="text-[0.55em] opacity-70">%</span>
              </span>
              <span aria-hidden className="eyebrow mt-1 opacity-80">
                {g}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex h-1.5 gap-1 overflow-hidden rounded-full">
          {GRAVITA.map((g) =>
            prob[g] > 0 ? (
              <m.div
                key={g}
                className={cn("rounded-full", GRAVITA_META[g].barra)}
                initial={false}
                animate={{ width: `${prob[g] * 100}%` }}
                transition={{ type: "spring", stiffness: 200, damping: 30 }}
              />
            ) : null,
          )}
        </div>
      </section>

      {inArrivo.length > 0 && fase !== "rivelato" && (
        <section
          aria-label="Conseguenze in arrivo"
          className="mb-6 rounded-2xl border border-violet-400/30 bg-violet-500/[0.07] p-4 shadow-[0_20px_60px_-30px_rgb(167_139_250/0.7)]"
        >
          <p className="eyebrow mb-3 flex items-center gap-2 text-violet-300">
            <Link2 className="size-3.5" aria-hidden /> Conseguenze in arrivo ({inArrivo.length})
          </p>
          <ul className="grid gap-2">
            {inArrivo.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-black/25 px-3.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{titoli.get(c.imprevistoId)}</p>
                  <p className="truncate text-xs text-muted-foreground">Conseguenza di «{c.origineTitolo}»</p>
                </div>
                <Button size="sm" variant="outline" disabled={inCorso} onClick={() => rivelaConseguenza(c)}>
                  Rivela
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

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
              className="display h-14 w-full gap-3 rounded-xl px-12 text-2xl italic shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_12px_48px_-10px_var(--color-volt)] sm:w-auto"
            >
              <Dices className={cn("size-5", inCorso && "animate-spin")} />
              {inCorso ? "Estrazione…" : "Genera imprevisto"}
            </Button>
          </m.div>
          {pool.length === 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Info className="size-4" aria-hidden />{" "}
              {bloccati > 0
                ? "Tutti gli imprevisti di questa categoria sono già in corso: completane uno nello storico."
                : "Nessun imprevisto in questa categoria."}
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
