"use client";

import { useState } from "react";
import { CalendarCheck, Dices, Info, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { PresidentCard, ToneBadge, type StatoCarta } from "@/components/societa/president-card";
import { SeasonDialog } from "@/components/societa/season-dialog";
import { selezionaCarrieraAttiva, useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { campionatoDi } from "@/lib/staff";
import { campionatoDiLega, legaDiCampionato, presidentiDiLega } from "@/lib/presidenti";
import {
  disponibilitaSorteggio,
  presidenteAttivo,
  statoValido,
  type EsitoStagione,
  type ModalitaSorteggio,
} from "@/lib/societa";
import { CAMPIONATI, type Campionato, type Presidente } from "@/types";

const AVVISO_TRASFERIMENTI =
  "Al cambio di presidente gli affari già chiusi restano validi: le nuove regole valgono dalla trattativa successiva.";

function etichettaSorteggio(modalita: ModalitaSorteggio, campionato: Campionato) {
  if (modalita === "reroll") return "Cambia presidente";
  if (modalita === "nuova_lega") return `Sorteggia in ${campionato}`;
  return "Sorteggia il presidente";
}

function descrizioneProbabilita(modalita: ModalitaSorteggio, attivo: Presidente | null) {
  if (modalita === "reroll" && attivo) return `${attivo.name} è escluso: una possibilità su due tra gli altri.`;
  return "Tre carte, una possibilità su tre ciascuna.";
}

/** Tab Società: presidente in carica, carte della lega e sorteggio. */
export function SocietaView() {
  // Cambiando carriera la vista riparte (campionato mostrato e animazioni).
  const id = useChaosStore((s) => s.carrieraAttivaId);
  return <Societa key={id} />;
}

function Societa() {
  const carriera = useCarrieraAttiva();
  const campionato = campionatoDi(carriera);
  const stato = statoValido(carriera.societa);
  const attivo = presidenteAttivo(stato);
  const disp = disponibilitaSorteggio(stato, campionato);

  const [scelta, setScelta] = useState<Campionato | null>(null);
  const [rivelato, setRivelato] = useState<{ id: string; n: number } | null>(null);
  const [dialogStagione, setDialogStagione] = useState(false);

  // Senza presidente il campionato è a scelta libera; dal primo sorteggio in poi
  // le altre leghe sono solo un'anteprima e si cambia con promozioni e retrocessioni.
  const visto = attivo ? (scelta ?? campionato) : campionato;
  const scegliCampionato = (c: Campionato) => {
    if (attivo) setScelta(c === campionato ? null : c);
    else useChaosStore.getState().impostaCampionato(c);
  };
  const legaVista = legaDiCampionato(visto);
  const anteprima = visto !== campionato;
  const fuoriLega = attivo !== null && attivo.league !== legaDiCampionato(campionato);

  const statoCarta = (p: Presidente): StatoCarta =>
    attivo && attivo.league === legaVista ? (p.id === attivo.id ? "attiva" : "attenuata") : "coperta";

  const sorteggia = () => {
    const e = useChaosStore.getState().sorteggiaPresidente();
    if (!e.ok) {
      toast.error("Sorteggio non disponibile", { description: e.errore });
      return;
    }
    const { presidente, precedente } = e.dati;
    setScelta(null);
    setRivelato((r) => ({ id: presidente.id, n: (r?.n ?? 0) + 1 }));
    const note = [
      precedente ? AVVISO_TRASFERIMENTI : null,
      presidente.rules.salary.mode === "fixed" ? "Stipendi bloccati: trovi il vincolo in Storico & Vincoli." : null,
    ].filter(Boolean);
    toast.success(`Nuovo presidente: ${presidente.name}`, { description: note.join(" ") || undefined });
  };

  const chiudiStagione = (r: { posizione: number; esito: EsitoStagione }) => {
    const e = useChaosStore.getState().chiudiStagione(r);
    if (!e.ok) {
      toast.error("Stagione non chiusa", { description: e.errore });
      return;
    }
    setScelta(null);
    const c = selezionaCarrieraAttiva(useChaosStore.getState());
    const dopo = disponibilitaSorteggio(statoValido(c.societa), campionatoDi(c));
    const note = [
      e.dati.campionato !== campionato ? `Dalla prossima stagione giochi in ${e.dati.campionato}.` : null,
      attivo && dopo.possibile ? "Ora puoi sorteggiare un nuovo presidente." : null,
    ].filter(Boolean);
    toast.success("Stagione chiusa", { description: note.join(" ") || undefined });
  };

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="Società"
        descrizione="Un presidente alla volta decide mercato, stipendi e rinnovi. Sorteggialo tra i tre del tuo campionato: ogni carta dice anche cosa serve per cambiarlo."
      />

      <div className="space-y-4">
        <section aria-labelledby="societa-in-carica" className="surface rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 id="societa-in-carica" className="eyebrow text-primary">
                Presidente in carica
              </h2>
              {attivo && stato ? (
                <>
                  <p className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="display text-2xl italic">{attivo.name}</span>
                    <ToneBadge presidente={attivo} />
                  </p>
                  <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                    <div className="flex gap-1.5">
                      <dt>Stagioni di mandato:</dt>
                      <dd className="font-semibold text-foreground" data-testid="stagioni-mandato">
                        {stato.seasons_in_charge}
                      </dd>
                    </div>
                    {stato.last_position !== undefined && (
                      <div className="flex gap-1.5">
                        <dt>Ultima stagione:</dt>
                        <dd className="font-semibold text-foreground">{stato.last_position}° posto</dd>
                      </div>
                    )}
                    <div className="flex gap-1.5">
                      <dt>Campionato:</dt>
                      <dd className="font-semibold text-foreground">{campionato}</dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Nessun presidente in carica. Scegli qui sotto il campionato della squadra, poi sorteggialo tra le sue
                  tre carte: da lì valgono le sue regole.
                </p>
              )}
            </div>
            <Button variant="outline" className="shrink-0" onClick={() => setDialogStagione(true)}>
              <CalendarCheck aria-hidden />
              Chiudi stagione
            </Button>
          </div>
          {fuoriLega && attivo && (
            <p className="mt-4 flex gap-2 rounded-xl border border-border bg-white/[0.02] px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                {attivo.name} è stato sorteggiato in {campionatoDiLega(attivo.league)}, ma la squadra ora gioca in{" "}
                {campionato}. Finché resta in carica valgono le sue regole, con il tetto stipendi della {campionato} se
                è più basso.
              </span>
            </p>
          )}
        </section>

        <section aria-labelledby="societa-sorteggio" className="surface rounded-2xl p-4 sm:p-5">
          <h2 id="societa-sorteggio" className="eyebrow text-primary">
            Presidenti
          </h2>
          <Segmented
            className="mt-3"
            ariaLabel={attivo ? "Campionato da mostrare" : "Campionato della squadra"}
            value={visto}
            onChange={scegliCampionato}
            opzioni={CAMPIONATI.map((c) => ({ valore: c, label: c }))}
          />

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {presidentiDiLega(legaVista).map((p) => {
              const appena = rivelato?.id === p.id;
              return (
                <PresidentCard
                  key={appena ? `${p.id}-${rivelato.n}` : p.id}
                  presidente={p}
                  stato={statoCarta(p)}
                  campionato={visto}
                  rivela={appena}
                />
              );
            })}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 text-sm" aria-live="polite">
              {anteprima ? (
                <p className="flex gap-2 text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    Anteprima della {visto}. La squadra gioca in {campionato}: il sorteggio si fa solo nel campionato
                    attuale.
                  </span>
                </p>
              ) : disp.possibile ? (
                <>
                  <p className="text-muted-foreground">{descrizioneProbabilita(disp.modalita, attivo)}</p>
                  {attivo && <p className="mt-1 text-xs text-muted-foreground/80">{AVVISO_TRASFERIMENTI}</p>}
                </>
              ) : (
                <div role="status">
                  <p className="flex items-center gap-2 font-semibold">
                    <Lock className="size-4 text-[#ff7a86]" aria-hidden />
                    Sorteggio bloccato
                  </p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-6 text-muted-foreground">
                    {disp.motivi.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <Button className="shrink-0" disabled={anteprima || !disp.possibile} onClick={sorteggia}>
              <Dices aria-hidden />
              {etichettaSorteggio(disp.modalita, campionato)}
            </Button>
          </div>
        </section>
      </div>

      <SeasonDialog
        open={dialogStagione}
        onOpenChange={setDialogStagione}
        campionato={campionato}
        onConferma={chiudiStagione}
      />
    </>
  );
}
