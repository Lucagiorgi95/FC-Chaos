"use client";

import { useEffect, useRef, useState } from "react";
import { Download, HardDrive, RefreshCw, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/dialogs";
import { useChaosStore } from "@/store/useChaosStore";
import { parseBackup } from "@/lib/validation";
import { notificaAggiornamento, ponteDesktop } from "@/lib/desktop";
import { cn } from "@/lib/utils";
import type { BackupFile } from "@/types";

function scaricaJson(dati: unknown, nomeFile: string) {
  const blob = new Blob([JSON.stringify(dati, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupMenu({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [inAttesa, setInAttesa] = useState<BackupFile | null>(null);
  const [versione, setVersione] = useState<string | null>(null);
  const desktop = versione !== null;

  useEffect(() => {
    void ponteDesktop()?.versione().then((v) => setVersione(v ?? null));
  }, []);

  const verificaAggiornamenti = async () => {
    const ponte = ponteDesktop();
    const s = await ponte?.aggiornamenti.verifica();
    // In sviluppo l'updater è spento: nessun evento arriverà, lo diciamo subito.
    if (ponte && s?.stato === "disattivato") notificaAggiornamento({ ...s, manuale: true }, toast, () => {});
  };

  const esporta = () => {
    const dati = useChaosStore.getState().esportaStato();
    const data = dati.esportatoIl.slice(0, 10);
    scaricaJson(dati, `fc-chaos-backup-${data}.json`);
    toast.success("Backup esportato", {
      description: `${dati.carriere.length} carriere · ${dati.imprevisti.length} imprevisti`,
    });
  };

  const leggiFile = async (file: File) => {
    const esito = parseBackup(await file.text());
    if (!esito.ok) {
      toast.error("Importazione non riuscita", { description: esito.errore });
      return;
    }
    setInAttesa(esito.dati);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Backup dei dati"
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-white/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
            iconOnly && "size-9 justify-center px-0",
            className,
          )}
        >
          <HardDrive className="size-4" aria-hidden />
          {!iconOnly && "Backup dati"}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Backup JSON (rose + imprevisti)</DropdownMenuLabel>
            <DropdownMenuItem onClick={esporta}>
              <Download className="size-4" /> Esporta backup
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" /> Importa backup…
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {desktop && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>FC Chaos v{versione}</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => void verificaAggiornamenti()}>
                  <RefreshCw className="size-4" /> Verifica aggiornamenti
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void leggiFile(file);
        }}
      />

      <ConfirmDialog
        open={inAttesa !== null}
        onOpenChange={(open) => !open && setInAttesa(null)}
        titolo="Sostituire tutti i dati?"
        descrizione={
          inAttesa
            ? `Il backup contiene ${inAttesa.carriere.length} carriere e ${inAttesa.imprevisti.length} imprevisti. I dati attuali verranno sovrascritti: esporta prima un backup se vuoi conservarli.`
            : ""
        }
        conferma="Importa"
        onConferma={() => {
          if (!inAttesa) return;
          const esito = useChaosStore.getState().importaStato(inAttesa);
          if (esito.ok) toast.success("Backup importato");
          else toast.error("Importazione non riuscita", { description: esito.errore });
        }}
      />
    </>
  );
}
