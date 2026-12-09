import {
  Briefcase,
  Dices,
  History,
  Landmark,
  ListChecks,
  Shirt,
  Siren,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Categoria, Gravita, Ruolo, Tag } from "@/types";

export const CATEGORIA_META: Record<Categoria, { icona: LucideIcon; breve: string }> = {
  Calciomercato: { icona: Briefcase, breve: "Mercato" },
  "Pre-Partita": { icona: Shirt, breve: "Pre-Partita" },
  "Società & Finanze": { icona: Landmark, breve: "Società" },
  "Spogliatoio & Infortuni": { icona: Stethoscope, breve: "Spogliatoio" },
};

export const GRAVITA_META: Record<
  Gravita,
  { etichetta: string; badge: string; testo: string; bordo: string; glow: string; barra: string }
> = {
  Bassa: {
    etichetta: "Bassa",
    badge: "bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30",
    testo: "text-sky-300",
    bordo: "border-sky-400/40",
    glow: "shadow-[0_0_40px_-12px_rgb(56_189_248/0.5)]",
    barra: "bg-sky-400",
  },
  Media: {
    etichetta: "Media",
    badge: "bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/35",
    testo: "text-amber-400",
    bordo: "border-amber-500/50",
    glow: "shadow-[0_0_48px_-12px_rgb(245_158_11/0.55)]",
    barra: "bg-amber-500",
  },
  Catastrofica: {
    etichetta: "Catastrofica",
    badge: "bg-red-500/15 text-red-400 ring-1 ring-red-500/40",
    testo: "text-red-400",
    bordo: "border-red-500/60",
    glow: "shadow-[0_0_60px_-10px_rgb(239_68_68/0.65)]",
    barra: "bg-red-500",
  },
};

export const RUOLO_META: Record<Ruolo, { nome: string; classe: string }> = {
  POR: { nome: "Portiere", classe: "bg-amber-500/15 text-amber-300" },
  DIF: { nome: "Difensore", classe: "bg-sky-500/15 text-sky-300" },
  CEN: { nome: "Centrocampista", classe: "bg-emerald-500/15 text-emerald-300" },
  ATT: { nome: "Attaccante", classe: "bg-rose-500/15 text-rose-300" },
};

export const TAG_META: Record<Tag, { descrizione: string }> = {
  GIOCATORE: { descrizione: "Giocatore disponibile casuale" },
  TITOLARE: { descrizione: "Uno dei primi 11 per OVR" },
  GIOVANE: { descrizione: "Under 21 (fallback: qualsiasi)" },
  CIFRA_M: { descrizione: "Cifra tra 5M € e 50M €" },
  PARTITE: { descrizione: "Da 1 a 5 partite" },
};

export interface VoceNav {
  href: "/" | "/rosa" | "/imprevisti" | "/storico";
  label: string;
  breve: string;
  icona: LucideIcon;
}

export const NAV: readonly VoceNav[] = [
  { href: "/", label: "Generatore", breve: "Genera", icona: Dices },
  { href: "/rosa", label: "La Mia Rosa", breve: "Rosa", icona: Users },
  { href: "/imprevisti", label: "Imprevisti", breve: "Imprevisti", icona: Siren },
  { href: "/storico", label: "Storico & Vincoli", breve: "Storico", icona: History },
];

export const ICONA_VINCOLI = ListChecks;
