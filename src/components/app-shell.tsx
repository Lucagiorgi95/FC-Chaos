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
    <Link href="/" className={cn("flex items-center gap-2 font-black tracking-tight", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground shadow-[0_0_24px_-6px_rgb(16_185_129/0.8)]">
        FC
      </span>
      <span className="text-lg italic">
        FC <span className="text-primary">CHAOS</span>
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
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar pt-(--titlebar-h) md:flex">
        <div className="flex h-14 items-center px-5">
          <Logo />
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 py-2" aria-label="Navigazione principale">
          {NAV.map(({ href, label, icona: Icona }) => {
            const attivo = isAttivo(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={attivo ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  attivo
                    ? "bg-primary/12 text-primary ring-1 ring-primary/25"
                    : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )}
              >
                <Icona className="size-4.5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-sidebar-border p-3">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            Carriera attiva
          </p>
          {idratato ? <CareerSwitcher className="w-full" /> : <div className="h-9 animate-pulse rounded-lg bg-white/5" />}
          {idratato && <BackupMenu className="w-full justify-start" />}
        </div>
      </aside>

      {/* Scorre solo questa colonna, sotto la barra del titolo: la scrollbar non tocca i pulsanti della finestra. */}
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto mt-(--titlebar-h)">
        {/* Header per finestre strette */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-white/5 bg-background/85 px-3 backdrop-blur-md md:hidden">
          <Logo className="shrink-0" />
          <div className="ml-auto flex min-w-0 items-center gap-1.5">
            {idratato && <CareerSwitcher className="max-w-[46vw]" />}
            {idratato && <BackupMenu iconOnly />}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-12">
          {children}
        </main>
      </div>

      {/* Barra in basso per finestre strette */}
      <nav
        aria-label="Navigazione principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0b1120]/95 backdrop-blur-md md:hidden"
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
                  {attivo && <span className="absolute top-0 h-0.5 w-10 rounded-full bg-primary" aria-hidden />}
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
