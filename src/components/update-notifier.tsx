"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { notificaAggiornamento, ponteDesktop } from "@/lib/desktop";

/** Ascolta l'updater del processo principale e mostra le notifiche. Montato una sola volta. */
export function UpdateNotifier() {
  useEffect(() => {
    const ponte = ponteDesktop();
    if (!ponte) return;
    const installa = () => void ponte.aggiornamenti.installa();
    // Un aggiornamento potrebbe essere già pronto prima del montaggio.
    void ponte.aggiornamenti.stato().then((s) => s?.stato === "pronto" && notificaAggiornamento(s, toast, installa));
    return ponte.aggiornamenti.onStato((s) => notificaAggiornamento(s, toast, installa));
  }, []);
  return null;
}
