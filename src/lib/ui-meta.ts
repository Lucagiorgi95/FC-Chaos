import {
  Briefcase,
  Building2,
  Dices,
  History,
  LayoutDashboard,
  Landmark,
  ScrollText,
  Shirt,
  Siren,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Categoria, Gravita, Ruolo, Tag, Tono } from "@/types";

export const CATEGORIA_META: Record<Categoria, { icona: LucideIcon; breve: string }> = {
  Calciomercato: { icona: Briefcase, breve: "Mercato" },
  "Partita & Spogliatoio": { icona: Shirt, breve: "Partita" },
  "Società & Finanze": { icona: Landmark, breve: "Società" },
};

export const GRAVITA_META: Record<
  Gravita,
  { etichetta: string; badge: string; testo: string; bordo: string; glow: string; barra: string }
> = {
  Bassa: {
    etichetta: "Bassa",
    badge: "bg-sky-400/10 text-sky-300 ring-1 ring-inset ring-sky-400/25",
    testo: "text-sky-300",
    bordo: "border-sky-400/35",
    glow: "shadow-[0_24px_80px_-24px_rgb(56_189_248/0.45)]",
    barra: "bg-sky-400",
  },
  Media: {
    etichetta: "Media",
    badge: "bg-amber-400/10 text-amber-300 ring-1 ring-inset ring-amber-400/30",
    testo: "text-amber-300",
    bordo: "border-amber-400/45",
    glow: "shadow-[0_24px_80px_-20px_rgb(251_191_36/0.5)]",
    barra: "bg-amber-400",
  },
  Catastrofica: {
    etichetta: "Catastrofica",
    badge: "bg-[#ff4d5e]/12 text-[#ff7a86] ring-1 ring-inset ring-[#ff4d5e]/35",
    testo: "text-[#ff7a86]",
    bordo: "border-[#ff4d5e]/55",
    glow: "shadow-[0_24px_90px_-16px_rgb(255_77_94/0.6)]",
    barra: "bg-[#ff4d5e]",
  },
};

export const RUOLO_META: Record<Ruolo, { nome: string; classe: string }> = {
  POR: { nome: "Portiere", classe: "bg-amber-400/10 text-amber-300 ring-amber-400/25" },
  DIF: { nome: "Difensore", classe: "bg-sky-400/10 text-sky-300 ring-sky-400/25" },
  CEN: { nome: "Centrocampista", classe: "bg-primary/10 text-primary ring-primary/25" },
  ATT: { nome: "Attaccante", classe: "bg-[#ff4d5e]/10 text-[#ff7a86] ring-[#ff4d5e]/30" },
};

/** Carattere del presidente: Negativo rosso, Neutro grigio, Positivo verde. */
export const TONO_META: Record<Tono, { etichetta: string; badge: string; anello: string; ritratto: string; glow: string }> = {
  negative: {
    etichetta: "Negativo",
    badge: "bg-[#ff4d5e]/12 text-[#ff7a86] ring-1 ring-inset ring-[#ff4d5e]/35",
    anello: "border-[#ff4d5e]/55",
    ritratto: "from-[#ff4d5e]/45 to-[#ff4d5e]/5 text-[#ffb3ba]",
    glow: "shadow-[0_24px_80px_-28px_rgb(255_77_94/0.55)]",
  },
  neutral: {
    etichetta: "Neutro",
    badge: "bg-zinc-400/10 text-zinc-300 ring-1 ring-inset ring-zinc-400/30",
    anello: "border-zinc-400/45",
    ritratto: "from-zinc-400/35 to-zinc-400/5 text-zinc-200",
    glow: "shadow-[0_24px_80px_-28px_rgb(161_161_170/0.45)]",
  },
  positive: {
    etichetta: "Positivo",
    badge: "bg-emerald-400/10 text-emerald-300 ring-1 ring-inset ring-emerald-400/30",
    anello: "border-emerald-400/50",
    ritratto: "from-emerald-400/40 to-emerald-400/5 text-emerald-200",
    glow: "shadow-[0_24px_80px_-28px_rgb(52_211_153/0.5)]",
  },
};

export const TAG_META: Record<Tag, { descrizione: string }> = {
  GIOCATORE: { descrizione: "Giocatore disponibile casuale" },
  TITOLARE: { descrizione: "Uno dei primi 11 per OVR" },
  GIOVANE: { descrizione: "Under 21 (fallback: qualsiasi)" },
  CIFRA_M: { descrizione: "Cifra in base al campionato (Serie A: 5M–50M €)" },
  STIPENDIO: { descrizione: "Stipendio settimanale in base al campionato" },
  PARTITE: { descrizione: "Sempre 1: al massimo una partita" },
};

export interface VoceNav {
  href: "/" | "/generatore" | "/rosa" | "/regole" | "/societa" | "/imprevisti" | "/storico";
  label: string;
  breve: string;
  icona: LucideIcon;
}

export const NAV: readonly VoceNav[] = [
  { href: "/", label: "Dashboard", breve: "Dashboard", icona: LayoutDashboard },
  { href: "/generatore", label: "Generatore", breve: "Genera", icona: Dices },
  { href: "/rosa", label: "La Mia Rosa", breve: "Rosa", icona: Users },
  { href: "/regole", label: "Regole", breve: "Regole", icona: ScrollText },
  { href: "/societa", label: "Società", breve: "Società", icona: Building2 },
  { href: "/imprevisti", label: "Imprevisti", breve: "Imprevisti", icona: Siren },
  { href: "/storico", label: "Storico & Vincoli", breve: "Storico", icona: History },
];
