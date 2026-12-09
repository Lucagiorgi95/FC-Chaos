/**
 * Parser CSV minimale conforme a RFC 4180:
 * - campi tra virgolette con separatori, a capo e virgolette raddoppiate ("")
 * - separatore `,` oppure `;` (Excel in italiano) rilevato dalla prima riga
 * - BOM UTF-8 iniziale ignorato, fine riga \n o \r\n
 */

export type Separatore = "," | ";";

/** Sceglie il separatore più frequente nella prima riga, fuori dalle virgolette. */
export function rilevaSeparatore(testo: string): Separatore {
  let virgole = 0;
  let puntiVirgola = 0;
  let inQuote = false;
  for (const ch of testo) {
    if (ch === '"') inQuote = !inQuote;
    else if (!inQuote && (ch === "\n" || ch === "\r")) break;
    else if (!inQuote && ch === ",") virgole++;
    else if (!inQuote && ch === ";") puntiVirgola++;
  }
  return puntiVirgola > virgole ? ";" : ",";
}

export interface RigaCsv {
  /** Numero della riga fisica (1-based) in cui inizia il record. */
  riga: number;
  campi: string[];
}

export function parseCsv(input: string, separatore?: Separatore): RigaCsv[] {
  const testo = input.replace(/^﻿/, "");
  const sep = separatore ?? rilevaSeparatore(testo);
  const righe: RigaCsv[] = [];

  let campi: string[] = [];
  let campo = "";
  let inQuote = false;
  let lineaCorrente = 1;
  let inizioRecord = 1;

  const chiudiRecord = () => {
    campi.push(campo);
    // Le righe completamente vuote vengono ignorate.
    if (!(campi.length === 1 && campi[0].trim() === "")) righe.push({ riga: inizioRecord, campi });
    campi = [];
    campo = "";
  };

  for (let i = 0; i < testo.length; i++) {
    const ch = testo[i];
    if (inQuote) {
      if (ch === '"') {
        if (testo[i + 1] === '"') {
          campo += '"';
          i++;
        } else inQuote = false;
      } else {
        if (ch === "\n") lineaCorrente++;
        campo += ch;
      }
      continue;
    }
    if (ch === '"' && campo.trim() === "") {
      campo = "";
      inQuote = true;
    } else if (ch === sep) {
      campi.push(campo);
      campo = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && testo[i + 1] === "\n") i++;
      chiudiRecord();
      lineaCorrente++;
      inizioRecord = lineaCorrente;
    } else {
      campo += ch;
    }
  }
  if (campo !== "" || campi.length > 0) chiudiRecord();
  return righe;
}

/** Serializza un campo per CSV (virgolette solo se servono). */
export function campoCsv(valore: string, sep: Separatore = ","): string {
  return /["\r\n]/.test(valore) || valore.includes(sep) ? `"${valore.replace(/"/g, '""')}"` : valore;
}

export function toCsv(righe: readonly (readonly string[])[], sep: Separatore = ","): string {
  return righe.map((r) => r.map((c) => campoCsv(c, sep)).join(sep)).join("\r\n") + "\r\n";
}
