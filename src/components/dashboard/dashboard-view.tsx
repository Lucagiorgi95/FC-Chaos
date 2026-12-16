"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Unlock } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { GravitaBadge } from "@/components/badges";
import { ListaVincoli } from "@/components/societa/lista-vincoli";
import { Ritratto, ToneBadge } from "@/components/societa/president-card";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { ETA_MAX_GIOVANE } from "@/lib/chaos-engine";
import { formattaStipendio } from "@/lib/campionato";
import { campionatoDi, fasciaStelle } from "@/lib/staff";
import { descriviRegole, disponibilitaSorteggio, presidenteAttivo, regoleCarriera, statoValido } from "@/lib/societa";
import { NAV, type VoceNav } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import { GRAVITA } from "@/types";

/** Ultimi vincoli in corso mostrati nel riquadro dello storico. */
const MAX_VINCOLI = 3;

function voce(href: VoceNav["href"]): VoceNav {
  return NAV.find((v) => v.href === href)!;
}

/** Riquadro della dashboard: titolo con l'icona della pagina e rimando alla pagina. */
function Riquadro({
  href,
  azione,
  className,
  children,
}: {
  href: VoceNav["href"];
  azione?: string;
  className?: string;
  children: ReactNode;
}) {
  const { label, icona: Icona } = voce(href);
  const id = `dashboard-${href.slice(1)}`;
  return (
    <section aria-labelledby={id} className={cn("surface flex flex-col rounded-2xl p-4 sm:p-5", className)}>
      <h2 id={id} className="eyebrow flex items-center gap-2 text-primary">
        <Icona className="size-4" aria-hidden />
        {label}
      </h2>
      <div className="mt-3 flex-1">{children}</div>
      <Link
        href={href}
        className="mt-4 inline-flex items-center gap-1.5 self-start text-sm font-medium text-primary hover:underline"
      >
        {azione ?? `Vai a ${label}`}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

/** Coppie etichetta/valore in colonna. */
function Dati({ dati, className }: { dati: { k: string; v: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-2", className)}>
      {dati.map(({ k, v }) => (
        <div key={k} className="rounded-xl border border-border bg-white/[0.02] px-3 py-2.5">
          <dt className="eyebrow text-muted-foreground">{k}</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Tab Dashboard: il riepilogo della carriera attiva, con il rimando a ogni pagina. */
export function DashboardView() {
  const carriera = useCarrieraAttiva();
  const imprevisti = useChaosStore((s) => s.imprevisti);
  const campionato = campionatoDi(carriera);

  // Società
  const stato = statoValido(carriera.societa);
  const presidente = presidenteAttivo(stato);
  const sorteggio = disponibilitaSorteggio(stato, campionato);
  const { tettoStipendio } = regoleCarriera(carriera);

  // Regole
  const { min, max } = fasciaStelle(campionato);

  // Rosa
  const { rosa, storico, inArrivo } = carriera;
  const disponibili = rosa.filter((g) => g.disponibile).length;
  const mediaOvr = rosa.length ? Math.round(rosa.reduce((a, g) => a + g.overall, 0) / rosa.length) : null;
  const giovani = rosa.filter((g) => g.eta <= ETA_MAX_GIOVANE).length;

  // Storico
  const inCorso = storico.filter((v) => v.stato === "In Corso");
  const completati = storico.length - inCorso.length;

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="Dashboard"
        descrizione="Il riepilogo della carriera: presidente, regole, rosa e vincoli. Ogni riquadro porta alla sua pagina."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Riquadro
          href="/societa"
          azione={presidente ? "Vai alla Società" : "Sorteggia il presidente"}
          className="md:col-span-2"
        >
          {presidente && stato ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <div>
                <div className="flex items-center gap-3.5">
                  <Ritratto presidente={presidente} />
                  <div className="min-w-0">
                    <ToneBadge presidente={presidente} />
                    <p className="display mt-1 truncate text-2xl italic">{presidente.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Stagioni di mandato: <span className="font-semibold text-foreground" data-testid="dashboard-mandato">{stato.seasons_in_charge}</span>
                    </p>
                  </div>
                </div>
                <p
                  className={cn(
                    "mt-4 flex items-start gap-2 text-sm",
                    sorteggio.possibile ? "text-emerald-300" : "text-muted-foreground",
                  )}
                  data-testid="dashboard-cambio"
                >
                  {sorteggio.possibile ? (
                    <Unlock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  ) : (
                    <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                  )}
                  <span>
                    {sorteggio.possibile ? "Il presidente si può cambiare." : `Cambio bloccato. ${sorteggio.motivi[0]}`}
                  </span>
                </p>
              </div>
              <ListaVincoli compatta vincoli={descriviRegole(presidente, campionato)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Nessun presidente in carica: mercato e rinnovi sono liberi. Sorteggialo tra le tre carte della {campionato}.
            </p>
          )}
        </Riquadro>

        <Riquadro href="/regole">
          <Dati
            dati={[
              { k: "Campionato", v: campionato },
              { k: "Stelle staff", v: `${min}–${max}` },
              {
                k: "Stipendio max",
                v: (
                  <span data-testid="dashboard-stipendio">
                    {tettoStipendio === null ? "Nessun limite" : formattaStipendio(tettoStipendio)}
                  </span>
                ),
              },
            ]}
          />
        </Riquadro>

        <Riquadro href="/rosa">
          <Dati
            dati={[
              { k: "Giocatori", v: rosa.length },
              { k: "Disponibili", v: disponibili },
              { k: "OVR medio", v: mediaOvr ?? "–" },
              { k: `Under ${ETA_MAX_GIOVANE}`, v: giovani },
            ]}
          />
        </Riquadro>

        <Riquadro href="/storico">
          <Dati
            dati={[
              { k: "In corso", v: inCorso.length },
              { k: "Completati", v: completati },
            ]}
          />
          {inCorso.length > 0 ? (
            <ul className="mt-3 space-y-1.5" aria-label="Vincoli in corso">
              {inCorso.slice(0, MAX_VINCOLI).map((v) => (
                <li key={v.id} className="flex items-center gap-2 text-sm">
                  <GravitaBadge gravita={v.gravita} className="shrink-0" />
                  <span className="truncate">{v.titolo}</span>
                </li>
              ))}
              {inCorso.length > MAX_VINCOLI && (
                <li className="text-xs text-muted-foreground">e altri {inCorso.length - MAX_VINCOLI}</li>
              )}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Nessun vincolo in corso.</p>
          )}
        </Riquadro>

        <Riquadro href="/generatore" azione="Vai al Generatore">
          <Dati
            dati={[
              { k: "Conseguenze in arrivo", v: inArrivo.length },
              { k: "Imprevisti accettati", v: storico.length },
            ]}
          />
          <p className="mt-3 truncate text-sm text-muted-foreground">
            {storico[0] ? (
              <>
                Ultimo: <span className="text-foreground">{storico[0].titolo}</span>
              </>
            ) : (
              "Nessun imprevisto accettato finora."
            )}
          </p>
        </Riquadro>

        <Riquadro href="/imprevisti" className="md:col-span-2">
          <Dati
            className="sm:grid-cols-4"
            dati={[
              { k: "Nel catalogo", v: imprevisti.length },
              ...GRAVITA.map((g) => ({ k: g, v: imprevisti.filter((i) => i.gravita === g).length })),
            ]}
          />
        </Riquadro>
      </div>
    </>
  );
}
