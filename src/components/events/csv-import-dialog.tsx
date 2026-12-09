"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, Download, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GravitaBadge } from "@/components/badges";
import { imprevistiToCsv, MODELLO_CSV, parseCsvImprevisti } from "@/lib/events-csv";
import { cn } from "@/lib/utils";
import type { Imprevisto, NuovoImprevisto } from "@/types";

/** Scarica un CSV con BOM UTF-8, così Excel mostra correttamente gli accenti. */
export function scaricaCsv(contenuto: string, nomeFile: string) {
  const blob = new Blob(["﻿" + contenuto], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeFile;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esistenti: readonly Imprevisto[];
  onImporta: (lista: NuovoImprevisto[]) => void;
}

export function CsvImportDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        {props.open && <CsvImportForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

const MAX_BYTES = 2 * 1024 * 1024;

export function CsvImportForm({ onOpenChange, esistenti, onImporta }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ nome: string; testo: string } | null>(null);
  const [erroreFile, setErroreFile] = useState<string | null>(null);
  const [trascina, setTrascina] = useState(false);

  const esito = useMemo(() => (file ? parseCsvImprevisti(file.testo, esistenti) : null), [file, esistenti]);

  const leggi = async (f: File | undefined) => {
    if (!f) return;
    setErroreFile(null);
    if (!/\.(csv|txt)$/i.test(f.name)) {
      setErroreFile("Seleziona un file .csv");
      return;
    }
    if (f.size > MAX_BYTES) {
      setErroreFile("File troppo grande (max 2 MB).");
      return;
    }
    setFile({ nome: f.name, testo: await f.text() });
  };

  const n = esito?.imprevisti.length ?? 0;

  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Importa imprevisti da CSV</DialogTitle>
        <DialogDescription>
          Colonne: <code className="rounded bg-white/10 px-1 font-mono text-xs">titolo, descrizione, categoria, gravita</code>.
          Separatore virgola o punto e virgola. Gli imprevisti già presenti vengono saltati.
        </DialogDescription>
      </DialogHeader>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setTrascina(true);
        }}
        onDragLeave={() => setTrascina(false)}
        onDrop={(e) => {
          e.preventDefault();
          setTrascina(false);
          void leggi(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors",
          trascina ? "border-primary bg-primary/10" : "border-white/15 bg-white/[0.03] hover:border-primary/50",
        )}
      >
        <FileSpreadsheet className="size-7 text-primary" aria-hidden />
        {file ? (
          <span className="text-sm font-semibold">{file.nome}</span>
        ) : (
          <span className="text-sm text-muted-foreground">
            Trascina qui il file CSV oppure <span className="font-semibold text-primary">sfoglia</span>
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          aria-label="File CSV degli imprevisti"
          onChange={(e) => {
            void leggi(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {erroreFile && <p className="text-sm text-destructive">{erroreFile}</p>}

      {esito && (
        <div className="grid gap-2 text-sm" aria-live="polite">
          <p className="flex items-center gap-2 text-primary">
            <CheckCircle2 className="size-4" aria-hidden />
            {n} {n === 1 ? "imprevisto da importare" : "imprevisti da importare"}
          </p>
          {n > 0 && (
            <ul className="max-h-40 space-y-1 overflow-y-auto rounded-lg bg-white/[0.03] p-2">
              {esito.imprevisti.map((i, k) => (
                <li key={k} className="flex items-center gap-2">
                  <GravitaBadge gravita={i.gravita} className="shrink-0" />
                  <span className="truncate">{i.titolo}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{i.categoria}</span>
                </li>
              ))}
            </ul>
          )}
          {esito.duplicati.length > 0 && (
            <p className="text-muted-foreground">
              {esito.duplicati.length} già presenti nel catalogo, verranno saltati.
            </p>
          )}
          {(esito.errori.length > 0 || esito.avvisi.length > 0) && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              {esito.errori.length > 0 && (
                <p className="mb-1.5 flex items-center gap-2 font-medium text-amber-400">
                  <AlertTriangle className="size-4" aria-hidden />
                  {esito.errori.length} {esito.errori.length === 1 ? "riga con errori" : "righe con errori"} (ignorate)
                </p>
              )}
              <ul className="max-h-32 space-y-1 overflow-y-auto text-xs">
                {esito.errori.map((e) => (
                  <li key={`e${e.riga}`}>
                    <span className="font-mono text-amber-300">Riga {e.riga}:</span> {e.messaggio}
                  </li>
                ))}
                {esito.avvisi.map((e) => (
                  <li key={`a${e.riga}`} className="text-muted-foreground">
                    <span className="font-mono">Riga {e.riga}:</span> {e.messaggio}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs">
        <Button type="button" variant="ghost" size="sm" onClick={() => scaricaCsv(MODELLO_CSV, "modello-imprevisti.csv")}>
          <Download /> Scarica modello
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={esistenti.length === 0}
          onClick={() => scaricaCsv(imprevistiToCsv(esistenti), "fc-chaos-imprevisti.csv")}
        >
          <Copy /> Esporta catalogo attuale
        </Button>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Annulla
        </Button>
        {!file ? (
          <Button type="button" onClick={() => inputRef.current?.click()}>
            <Upload /> Scegli file
          </Button>
        ) : (
          <Button
            type="button"
            disabled={n === 0}
            onClick={() => {
              if (!esito) return;
              onImporta(esito.imprevisti);
              onOpenChange(false);
            }}
          >
            Importa {n > 0 ? n : ""}
          </Button>
        )}
      </DialogFooter>
    </div>
  );
}
