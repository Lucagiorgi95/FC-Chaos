"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Banknote, Binoculars, Dumbbell, Star, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ListaVincoli } from "@/components/societa/lista-vincoli";
import { ToneBadge } from "@/components/societa/president-card";
import { Segmented } from "@/components/segmented";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { formattaStipendio } from "@/lib/campionato";
import { campionatoDi, fasciaStelle, RUOLI_STAFF, type RuoloStaff } from "@/lib/staff";
import { descriviRegole, regoleCarriera } from "@/lib/societa";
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

function Sezione({ id, titolo, testo, children }: { id: string; titolo: string; testo: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="surface rounded-2xl p-4 sm:p-5">
      <h2 id={id} className="eyebrow text-primary">
        {titolo}
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{testo}</p>
      {children}
    </section>
  );
}

const RIGA = "flex items-center gap-3 rounded-xl border border-border bg-white/[0.02] px-4 py-3";

/** Pagina Regole: il campionato della carriera decide stelle dello staff e tetto agli stipendi. */
export function RulesView() {
  const carriera = useCarrieraAttiva();
  const campionato = campionatoDi(carriera);
  const { min, max } = fasciaStelle(campionato);
  // Tetto effettivo: campionato e, se blocca gli stipendi, presidente in carica.
  const { presidente, tettoLega, bloccoPresidente, tettoStipendio: tetto } = regoleCarriera(carriera);
  const bloccato = bloccoPresidente !== null && presidente !== null;

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="Regole"
        descrizione="Più il campionato è importante, più lo staff è forte e meno sono i limiti sugli stipendi. Anche le cifre degli imprevisti si adattano al campionato."
      />

      <div className="space-y-4">
        <Sezione
          id="regole-campionato"
          titolo="Campionato"
          testo="Scegli in quale campionato gioca il club in questa carriera."
        >
          <Segmented
            className="mt-3"
            ariaLabel="Campionato"
            value={campionato}
            onChange={(c) => useChaosStore.getState().impostaCampionato(c)}
            opzioni={CAMPIONATI.map((c) => ({ valore: c, label: c }))}
          />
        </Sezione>

        <Sezione
          id="regole-staff"
          titolo="Staff"
          testo={`In ${campionato} osservatori e preparatori possono avere da ${stelle(min)} a ${stelle(max)}, non di più.`}
        >
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {RUOLI_STAFF.map((ruolo) => {
              const Icona = ICONA[ruolo];
              return (
                <li key={ruolo} className={RIGA}>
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
        </Sezione>

        <Sezione
          id="regole-stipendi"
          titolo="Stipendi"
          testo={
            bloccato
              ? `${presidente.name} blocca gli stipendi: nessun acquisto o rinnovo sopra ${formattaStipendio(tetto!)}${
                  tettoLega === null ? "" : ` (tetto della ${campionato}: ${formattaStipendio(tettoLega)})`
                }.`
              : tetto === null
                ? `In ${campionato} non c'è limite allo stipendio dei giocatori.`
                : `In ${campionato} nessun giocatore può guadagnare più di ${formattaStipendio(tetto)}.`
          }
        >
          <div className={`mt-4 ${RIGA}`}>
            <Banknote className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <p className="min-w-0 flex-1 text-[15px] font-semibold">Stipendio massimo per giocatore</p>
            <span className="shrink-0 text-sm font-semibold text-primary" data-testid="stipendio-max">
              {tetto === null ? "Nessun limite" : formattaStipendio(tetto)}
            </span>
          </div>
        </Sezione>

        <Sezione
          id="regole-presidente"
          titolo="Presidente"
          testo={
            presidente ? (
              <>
                Vincoli di <span className="font-semibold text-foreground">{presidente.name}</span>{" "}
                <ToneBadge presidente={presidente} className="ml-1 align-middle" />
              </>
            ) : (
              "Nessun presidente in carica: mercato e rinnovi sono liberi."
            )
          }
        >
          {presidente && <ListaVincoli className="mt-4" vincoli={descriviRegole(presidente, campionato)} />}
          <Link href="/societa" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
            {presidente ? "Vai alla Società" : "Sorteggia il presidente nella Società"}
          </Link>
        </Sezione>
      </div>
    </>
  );
}
