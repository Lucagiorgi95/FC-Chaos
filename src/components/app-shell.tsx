"use client";

import Link from "next/link";
import { LazyMotion, domAnimation } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CareerSwitcher } from "@/components/career-switcher";
import { BackupMenu } from "@/components/backup-menu";
import { UpdateNotifier } from "@/components/update-notifier";
import { useHasHydrated } from "@/store/useChaosStore";
import { NAV } from "@/lib/ui-meta";
import { cn } from "@/lib/utils";

function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="FC Chaos — Generatore" className={cn("group flex items-center gap-2.5", className)}>
      {/* Marchio: scudetto obliquo "volt" */}
      <span className="slant grid h-8 w-10 place-items-center bg-primary pr-1.5 text-primary-foreground shadow-[0_0_28px_-8px_var(--color-volt)]">
        <span className="display text-[17px] italic leading-none">FC</span>
      </span>
      <span className="display text-[22px] italic leading-none tracking-wide">
        Chaos
      </span>
    </Link>
  );
}

function isAttivo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const idratato = useHasHydrated();

  return (
    // Solo le feature di animazione usate (niente layout/drag): bundle più leggero.
    // `strict` impedisce di reintrodurre per errore il componente `motion` completo.
    <LazyMotion features={domAnimation} strict>
    <div className="flex h-dvh w-full overflow-hidden">
      <UpdateNotifier />
      {/* Sidebar desktop */}
      {/* La sidebar sale fino in cima: la barra del titolo ne prende il colore. */}
      <aside className="hidden h-full w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar pt-(--titlebar-h) md:flex">
        <div className="flex h-14 items-center px-5">
          <Logo />
        </div>
        <p className="eyebrow mt-4 px-5 text-muted-foreground/60">Menu</p>
        <nav className="mt-2 flex flex-1 flex-col gap-0.5 px-3" aria-label="Navigazione principale">
          {NAV.map(({ href, label, icona: Icona }) => {
            const attivo = isAttivo(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={attivo ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  attivo
                    ? "bg-white/[0.06] text-foreground"
                    : "text-muted-foreground hover:bg-white/[0.035] hover:text-foreground",
                )}
              >
                {/* Indicatore della voce attiva */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-primary transition-opacity",
                    attivo ? "opacity-100 shadow-[0_0_12px_var(--color-volt)]" : "opacity-0",
                  )}
                />
                <Icona className={cn("size-[18px] transition-colors", attivo && "text-primary")} aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 space-y-2 rounded-xl border border-sidebar-border bg-white/[0.02] p-3">
          <p className="eyebrow px-0.5 text-muted-foreground/70">Carriera attiva</p>
          {idratato ? <CareerSwitcher className="w-full" /> : <div className="h-9 animate-pulse rounded-lg bg-white/5" />}
          {idratato && <BackupMenu className="w-full justify-start" />}
        </div>
      </aside>

      {/* Il fondo (riflettore) copre anche la zona della barra del titolo; scorre solo la colonna
          interna, così la scrollbar non finisce sotto i pulsanti della finestra. */}
      <div className="stadium-light flex min-w-0 flex-1 flex-col pt-(--titlebar-h)">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {/* Header per finestre strette */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/80 px-3 backdrop-blur-md md:hidden">
          <Logo className="shrink-0" />
          <div className="ml-auto flex min-w-0 items-center gap-1.5">
            {idratato && <CareerSwitcher className="max-w-[46vw]" />}
            {idratato && <BackupMenu iconOnly />}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 md:px-10 md:pt-7 md:pb-14">
          {children}
        </main>
      </div>
      </div>

      {/* Barra in basso per finestre strette */}
      <nav
        aria-label="Navigazione principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-sidebar/95 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-4">
          {NAV.map(({ href, breve, icona: Icona }) => {
            const attivo = isAttivo(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={attivo ? "page" : undefined}
                  className={cn(
                    "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                    attivo ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {attivo && <span className="absolute top-0 h-[3px] w-10 rounded-b-full bg-primary shadow-[0_0_12px_var(--color-volt)]" aria-hidden />}
                  <Icona className="size-5" aria-hidden />
                  {breve}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
    </LazyMotion>
  );
}
