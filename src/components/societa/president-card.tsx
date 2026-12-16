"use client";

import { useState } from "react";
import Image from "next/image";
import { m, useReducedMotion } from "framer-motion";
import { Crown, Flag, Quote } from "lucide-react";
import { ListaVincoli } from "@/components/societa/lista-vincoli";
import { descriviCondizioniCambio, descriviRegole } from "@/lib/societa";
import { TONO_META } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";
import type { Campionato, Presidente } from "@/types";

/**
 * - coperta: prima del sorteggio, si vede solo il dorso.
 * - attiva: il presidente in carica.
 * - attenuata: scoperta ma non in carica.
 */
export type StatoCarta = "coperta" | "attiva" | "attenuata";

interface Props {
  presidente: Presidente;
  stato: StatoCarta;
  /** Campionato della squadra: lo stipendio bloccato tiene conto del suo tetto. */
  campionato: Campionato;
  /** Se true la carta entra girandosi (appena sorteggiata). */
  rivela?: boolean;
}

/** Iniziali del nome: "Ottavio Spilorci" → "OS". */
function iniziali(nome: string) {
  const parti = nome.trim().split(/\s+/);
  return ((parti[0]?.[0] ?? "") + (parti.length > 1 ? parti[parti.length - 1][0] : "")).toUpperCase();
}

/**
 * Ritratto del personaggio (`portrait` della configurazione) sul colore del
 * carattere. Senza immagine, o se non si carica, mostra le iniziali.
 */
export function Ritratto({ presidente }: { presidente: Presidente }) {
  const [errore, setErrore] = useState(false);
  const classe = cn(
    "grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br ring-1 ring-inset ring-white/10",
    TONO_META[presidente.tone].ritratto,
  );
  const alt = `Ritratto di ${presidente.name}`;

  if (presidente.portrait && !errore) {
    return (
      <span className={classe}>
        <Image
          src={presidente.portrait}
          alt={alt}
          width={64}
          height={64}
          className="size-full object-cover"
          unoptimized
          draggable={false}
          onError={() => setErrore(true)}
        />
      </span>
    );
  }
  return (
    <span role="img" aria-label={alt} className={cn(classe, "display text-xl italic")}>
      {iniziali(presidente.name)}
    </span>
  );
}

export function ToneBadge({ presidente, className }: { presidente: Pick<Presidente, "tone">; className?: string }) {
  const meta = TONO_META[presidente.tone];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em]",
        meta.badge,
        className,
      )}
    >
      {meta.etichetta}
    </span>
  );
}

function Fronte({ presidente, stato, campionato }: Omit<Props, "rivela">) {
  const meta = TONO_META[presidente.tone];
  return (
    <div
      className={cn(
        "surface flex h-full flex-col gap-3.5 rounded-2xl border-2 p-4 transition-[opacity,filter] duration-300",
        stato === "attiva" ? cn(meta.anello, meta.glow) : "border-transparent",
        stato === "attenuata" && "opacity-45 saturate-50",
      )}
    >
      <div className="flex items-start gap-3">
        <Ritratto presidente={presidente} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneBadge presidente={presidente} />
            {stato === "attiva" && (
              <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-primary ring-1 ring-inset ring-primary/30">
                <Crown className="size-3" aria-hidden />
                In carica
              </span>
            )}
          </div>
          <h3 className="display mt-1.5 text-[1.35rem] italic leading-tight">{presidente.name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {presidente.age} anni · {presidente.nationality}
            {presidente.placeholder && <span className="ml-1.5 text-muted-foreground/60">(segnaposto)</span>}
          </p>
        </div>
      </div>

      <blockquote className="flex gap-2 text-[13px] italic leading-snug text-foreground/90">
        <Quote className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <span>{presidente.motto}</span>
      </blockquote>
      <p className="text-xs leading-relaxed text-muted-foreground">{presidente.bio}</p>

      <ListaVincoli vincoli={descriviRegole(presidente, campionato)} compatta />

      <p className="mt-auto flex gap-2 border-t border-border pt-3 text-xs leading-snug text-muted-foreground">
        <Flag className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>{descriviCondizioniCambio(presidente)}</span>
      </p>
    </div>
  );
}

function Dorso({ lega }: { lega: string }) {
  return (
    <div className="stage broadcast-stripes flex h-full min-h-72 flex-col items-center justify-center gap-3 rounded-2xl border border-border">
      <span className="slant grid h-12 w-16 place-items-center bg-primary pr-2 text-primary-foreground shadow-[0_0_28px_-8px_var(--color-volt)]">
        <span className="display text-2xl italic leading-none">{lega}</span>
      </span>
      <span className="eyebrow text-muted-foreground">Presidente</span>
      <span className="display text-5xl italic text-white/15" aria-hidden>
        ?
      </span>
    </div>
  );
}

/** Carta presidente: fronte con profilo e vincoli, dorso prima del sorteggio. */
export function PresidentCard({ presidente, stato, campionato, rivela }: Props) {
  const riduci = useReducedMotion();
  const coperta = stato === "coperta";
  const transition = riduci ? { duration: 0 } : { type: "spring" as const, stiffness: 140, damping: 18 };

  return (
    <article
      aria-label={coperta ? "Carta coperta" : `Presidente ${presidente.name}`}
      data-stato={stato}
      className="[perspective:1400px]"
    >
      <m.div
        className="relative grid h-full [transform-style:preserve-3d]"
        initial={rivela && !riduci ? { rotateY: 180 } : false}
        animate={{ rotateY: coperta ? 180 : 0 }}
        transition={transition}
      >
        {/* Fronte e dorso nella stessa cella: la carta prende l'altezza della faccia più alta. */}
        <div className="[grid-area:1/1] [backface-visibility:hidden]" aria-hidden={coperta} inert={coperta}>
          <Fronte presidente={presidente} stato={stato} campionato={campionato} />
        </div>
        <div
          className="[grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)]"
          aria-hidden={!coperta}
        >
          <Dorso lega={presidente.league} />
        </div>
      </m.div>
    </article>
  );
}
