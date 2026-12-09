/**
 * Ponte verso il processo principale Electron (esposto da electron/preload.js).
 * Nel browser o nei test `window.fcChaos` non esiste: tutte le funzioni
 * degradano a "non disponibile".
 */

export type FaseAggiornamento =
  | "disattivato"
  | "inattivo"
  | "verifica"
  | "disponibile"
  | "download"
  | "pronto"
  | "aggiornato"
  | "errore";

export interface StatoAggiornamento {
  stato: FaseAggiornamento;
  versione?: string;
  percentuale?: number;
  messaggio?: string;
  /** true se è la risposta a un controllo avviato dall'utente. */
  manuale?: boolean;
}

export interface PonteDesktop {
  versione: () => Promise<string | null>;
  aggiornamenti: {
    stato: () => Promise<StatoAggiornamento | null>;
    verifica: () => Promise<StatoAggiornamento | null>;
    installa: () => Promise<boolean>;
    onStato: (cb: (s: StatoAggiornamento) => void) => () => void;
  };
}

declare global {
  interface Window {
    fcChaos?: PonteDesktop;
  }
}

export const ponteDesktop = (): PonteDesktop | null =>
  typeof window !== "undefined" && window.fcChaos ? window.fcChaos : null;

export const ID_TOAST_AGGIORNAMENTO = "aggiornamento";

interface ToastApi {
  (msg: string, opz?: object): unknown;
  success: (msg: string, opz?: object) => unknown;
  info: (msg: string, opz?: object) => unknown;
  error: (msg: string, opz?: object) => unknown;
  loading: (msg: string, opz?: object) => unknown;
  dismiss: (id?: string) => unknown;
}

/**
 * Traduce uno stato dell'updater in notifiche. Gli aggiornamenti scoperti in
 * automatico restano silenziosi finché non sono pronti; i controlli manuali
 * mostrano ogni passaggio.
 */
export function notificaAggiornamento(s: StatoAggiornamento, toast: ToastApi, installa: () => void) {
  const id = ID_TOAST_AGGIORNAMENTO;
  switch (s.stato) {
    case "pronto":
      toast.success(`FC Chaos ${s.versione ?? ""} è pronto`.replace("  ", " "), {
        id,
        description: "Riavvia per installare l'aggiornamento. Altrimenti verrà installato alla chiusura.",
        duration: Infinity,
        action: { label: "Riavvia ora", onClick: installa },
      });
      return;
    case "verifica":
      if (s.manuale) toast.loading("Verifica aggiornamenti…", { id });
      return;
    case "disponibile":
      if (s.manuale) toast.loading(`Scarico la versione ${s.versione}…`, { id });
      return;
    case "download":
      if (s.manuale) toast.loading(`Scarico la versione ${s.versione ?? ""}… ${s.percentuale ?? 0}%`, { id });
      return;
    case "aggiornato":
      if (s.manuale) toast.success("Hai già l'ultima versione", { id });
      return;
    case "errore":
      if (s.manuale) toast.error("Impossibile verificare gli aggiornamenti", { id, description: s.messaggio });
      return;
    case "disattivato":
      if (s.manuale) toast.info("Gli aggiornamenti automatici funzionano solo nell'app installata", { id });
      return;
    default:
      return;
  }
}
