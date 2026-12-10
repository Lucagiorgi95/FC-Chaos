"use client";

import { useMemo, useState } from "react";
import { ClipboardPaste, Pencil, Plus, Star, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { RuoloBadge } from "@/components/badges";
import { ConfirmDialog } from "@/components/dialogs";
import { EmptyState, PageHeader } from "@/components/page-header";
import { Segmented } from "@/components/segmented";
import { PlayerFormDialog } from "@/components/roster/player-form-dialog";
import { BulkImportDialog } from "@/components/roster/bulk-import-dialog";
import { StaffRules } from "@/components/roster/staff-rules";
import { useCarrieraAttiva, useChaosStore } from "@/store/useChaosStore";
import { ETA_MAX_GIOVANE, titolari } from "@/lib/chaos-engine";
import { cn } from "@/lib/utils";
import { RUOLI, type Giocatore, type Ruolo } from "@/types";

type FiltroRuolo = Ruolo | "TUTTI";
type Modale =
  | { tipo: "nuovo" }
  | { tipo: "modifica"; giocatore: Giocatore }
  | { tipo: "elimina"; giocatore: Giocatore }
  | { tipo: "bulk" }
  | { tipo: "svuota" }
  | null;

const ORDINE_RUOLO: Record<Ruolo, number> = { POR: 0, DIF: 1, CEN: 2, ATT: 3 };

export function RosterView() {
  const carriera = useCarrieraAttiva();
  const azioni = useChaosStore.getState();
  const [filtro, setFiltro] = useState<FiltroRuolo>("TUTTI");
  const [modale, setModale] = useState<Modale>(null);
  const chiudi = (open: boolean) => !open && setModale(null);

  const rosa = carriera.rosa;
  const idTitolari = useMemo(() => new Set(titolari(rosa).map((g) => g.id)), [rosa]);
  const visibili = useMemo(
    () =>
      rosa
        .filter((g) => filtro === "TUTTI" || g.ruolo === filtro)
        .sort((a, b) => ORDINE_RUOLO[a.ruolo] - ORDINE_RUOLO[b.ruolo] || b.overall - a.overall),
    [rosa, filtro],
  );

  const disponibili = rosa.filter((g) => g.disponibile).length;
  const mediaOvr = rosa.length ? Math.round(rosa.reduce((a, g) => a + g.overall, 0) / rosa.length) : 0;
  const u21 = rosa.filter((g) => g.eta <= ETA_MAX_GIOVANE).length;

  return (
    <>
      <PageHeader
        kicker={carriera.nome}
        titolo="La Mia Rosa"
        descrizione="Il generatore pesca da qui i nomi per i tag giocatore."
        azioni={
          <>
            <Button variant="outline" onClick={() => setModale({ tipo: "bulk" })}>
              <ClipboardPaste /> Importa elenco
            </Button>
            <Button onClick={() => setModale({ tipo: "nuovo" })}>
              <Plus /> Giocatore
            </Button>
          </>
        }
      />

      <dl className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "Giocatori", v: rosa.length },
          { k: "Disponibili", v: disponibili },
          { k: "OVR medio", v: mediaOvr || "–" },
          { k: `Under ${ETA_MAX_GIOVANE}`, v: u21 },
        ].map((s) => (
          <div key={s.k} className="surface rounded-2xl px-4 py-3.5">
            <dt className="eyebrow text-muted-foreground">{s.k}</dt>
            <dd className="display mt-1.5 text-4xl tabular-nums">{s.v}</dd>
          </div>
        ))}
      </dl>

      <StaffRules />

      {rosa.length === 0 ? (
        <EmptyState
          icona={<Users className="size-5" />}
          titolo="Rosa vuota"
          testo="Aggiungi i giocatori uno alla volta oppure incolla l'elenco completo con l'importazione rapida."
          azione={
            <Button onClick={() => setModale({ tipo: "bulk" })}>
              <ClipboardPaste /> Importa elenco
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Segmented
              ariaLabel="Filtra per ruolo"
              value={filtro}
              onChange={setFiltro}
              opzioni={[{ valore: "TUTTI", label: "Tutti" }, ...RUOLI.map((r) => ({ valore: r, label: r }))]}
            />
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setModale({ tipo: "svuota" })}>
              <Trash2 /> Svuota rosa
            </Button>
          </div>

          <ul aria-label="Giocatori" className="surface divide-y divide-white/[0.05] overflow-hidden rounded-2xl">
            {visibili.map((g) => (
              <li
                key={g.id}
                className={cn("flex items-center gap-3.5 px-3 py-3 transition-colors hover:bg-white/[0.02] sm:px-5", !g.disponibile && "opacity-50")}
              >
                <RuoloBadge ruolo={g.ruolo} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[15px] font-semibold">
                    <span className="truncate">{g.nome}</span>
                    {idTitolari.has(g.id) && (
                      <Star className="size-3.5 shrink-0 fill-primary text-primary" aria-label="Tra i primi 11" />
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {g.eta} anni
                    {g.eta <= ETA_MAX_GIOVANE && <span className="ml-1.5 text-sky-300">U21</span>}
                    {!g.disponibile && <span className="ml-1.5 text-red-400">Indisponibile</span>}
                  </p>
                </div>
                <span
                  className={cn(
                    "display grid h-9 w-12 place-items-center rounded-lg text-2xl tabular-nums ring-1 ring-inset",
                    g.overall >= 85
                      ? "bg-primary/12 text-primary ring-primary/30"
                      : g.overall >= 75
                        ? "bg-white/[0.06] text-foreground ring-white/10"
                        : "bg-white/[0.03] text-muted-foreground ring-white/[0.06]",
                  )}
                  title="Overall"
                >
                  {g.overall}
                </span>
                <Switch
                  checked={g.disponibile}
                  onCheckedChange={() => azioni.toggleDisponibile(g.id)}
                  aria-label={`${g.nome} disponibile`}
                />
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Modifica ${g.nome}`}
                    onClick={() => setModale({ tipo: "modifica", giocatore: g })}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Elimina ${g.nome}`}
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setModale({ tipo: "elimina", giocatore: g })}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
            {visibili.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">Nessun giocatore in questo ruolo.</li>
            )}
          </ul>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Star className="size-3 fill-primary text-primary" aria-hidden /> = tra i primi 11 per OVR (pool di {"{TITOLARE}"})
          </p>
        </>
      )}

      <PlayerFormDialog
        open={modale?.tipo === "nuovo" || modale?.tipo === "modifica"}
        onOpenChange={chiudi}
        giocatore={modale?.tipo === "modifica" ? modale.giocatore : null}
        onSalva={(dati) => {
          if (modale?.tipo === "modifica") {
            azioni.aggiornaGiocatore(modale.giocatore.id, dati);
            toast.success("Giocatore aggiornato");
          } else {
            azioni.aggiungiGiocatore(dati);
            toast.success(`${dati.nome} aggiunto alla rosa`);
          }
        }}
      />
      <BulkImportDialog
        open={modale?.tipo === "bulk"}
        onOpenChange={chiudi}
        onImporta={(lista) => {
          azioni.aggiungiGiocatori(lista);
          toast.success(`${lista.length} giocatori importati`);
        }}
      />
      <ConfirmDialog
        open={modale?.tipo === "elimina"}
        onOpenChange={chiudi}
        titolo={modale?.tipo === "elimina" ? `Eliminare ${modale.giocatore.nome}?` : ""}
        descrizione="Il giocatore verrà rimosso dalla rosa di questa carriera."
        onConferma={() => modale?.tipo === "elimina" && azioni.eliminaGiocatore(modale.giocatore.id)}
      />
      <ConfirmDialog
        open={modale?.tipo === "svuota"}
        onOpenChange={chiudi}
        titolo="Svuotare la rosa?"
        descrizione={`Tutti i ${rosa.length} giocatori di «${carriera.nome}» verranno rimossi.`}
        conferma="Svuota"
        onConferma={() => azioni.svuotaRosa()}
      />
    </>
  );
}
