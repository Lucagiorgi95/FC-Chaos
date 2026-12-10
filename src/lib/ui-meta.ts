import {
  Briefcase,
  Dices,
  History,
  Landmark,
  ScrollText,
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

export const TAG_META: Record<Tag, { descrizione: string }> = {
  GIOCATORE: { descrizione: "Giocatore disponibile casuale" },
  TITOLARE: { descrizione: "Uno dei primi 11 per OVR" },
  GIOVANE: { descrizione: "Under 21 (fallback: qualsiasi)" },
  CIFRA_M: { descrizione: "Cifra in base al campionato (Serie A: 5M–50M €)" },
  STIPENDIO: { descrizione: "Stipendio settimanale in base al campionato" },
  PARTITE: { descrizione: "Da 1 a 5 partite" },
};

export interface VoceNav {
  href: "/" | "/rosa" | "/regole" | "/imprevisti" | "/storico";
  label: string;
  breve: string;
  icona: LucideIcon;
}

export const NAV: readonly VoceNav[] = [
  { href: "/", label: "Generatore", breve: "Genera", icona: Dices },
  { href: "/rosa", label: "La Mia Rosa", breve: "Rosa", icona: Users },
  { href: "/regole", label: "Regole", breve: "Regole", icona: ScrollText },
  { href: "/imprevisti", label: "Imprevisti", breve: "Imprevisti", icona: Siren },
  { href: "/storico", label: "Storico & Vincoli", breve: "Storico", icona: History },
];
