// @ts-check
/**
 * Aggiornamenti automatici (electron-updater, GitHub Releases).
 *
 * Logica separata dal processo principale per poterla testare con un
 * autoUpdater finto. Lo stato è un piccolo automa inviato al renderer:
 *   disattivato | inattivo | verifica | disponibile | download | pronto | aggiornato | errore
 */

const CONTROLLO_AVVIO_MS = 10_000;
const CONTROLLO_PERIODICO_MS = 6 * 60 * 60 * 1000;

/**
 * @typedef {{ stato: "disattivato" | "inattivo" | "verifica" | "disponibile" | "download" | "pronto" | "aggiornato" | "errore",
 *   versione?: string, percentuale?: number, messaggio?: string, manuale?: boolean }} StatoAggiornamento
 */

/**
 * @param {{
 *   autoUpdater: import("node:events").EventEmitter & {
 *     autoDownload: boolean, autoInstallOnAppQuit: boolean, logger?: unknown,
 *     checkForUpdates: () => Promise<unknown>, quitAndInstall: (silent?: boolean, forceRun?: boolean) => void },
 *   abilitato: boolean,
 *   invia: (stato: StatoAggiornamento) => void,
 *   setTimeout?: typeof setTimeout,
 *   setInterval?: typeof setInterval,
 * }} opzioni
 */
function creaAggiornamenti({ autoUpdater, abilitato, invia, setTimeout: st = setTimeout, setInterval: si = setInterval }) {
  /** @type {StatoAggiornamento} */
  let stato = abilitato ? { stato: "inattivo" } : { stato: "disattivato" };
  /** Il prossimo esito è la risposta a un controllo chiesto dall'utente. */
  let manuale = false;

  /** @param {StatoAggiornamento} s */
  const imposta = (s) => {
    stato = s;
    invia(s);
  };

  if (abilitato) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.logger = null;

    autoUpdater.on("checking-for-update", () => imposta({ stato: "verifica", manuale }));
    autoUpdater.on("update-available", (/** @type {{version: string}} */ info) =>
      imposta({ stato: "disponibile", versione: info.version, manuale }),
    );
    autoUpdater.on("update-not-available", () => {
      imposta({ stato: "aggiornato", manuale });
      manuale = false;
    });
    autoUpdater.on("download-progress", (/** @type {{percent: number}} */ p) =>
      imposta({ stato: "download", versione: stato.versione, percentuale: Math.round(p.percent), manuale }),
    );
    autoUpdater.on("update-downloaded", (/** @type {{version: string}} */ info) => {
      imposta({ stato: "pronto", versione: info.version, manuale });
      manuale = false;
    });
    autoUpdater.on("error", (/** @type {Error} */ err) => {
      imposta({ stato: "errore", messaggio: err?.message ?? String(err), manuale });
      manuale = false;
    });
  }

  /** @param {boolean} [daUtente] */
  async function verifica(daUtente = false) {
    if (!abilitato) return stato;
    // Download già in corso o pronto: niente nuovo controllo.
    if (stato.stato === "download" || stato.stato === "pronto") return stato;
    manuale = daUtente;
    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      imposta({ stato: "errore", messaggio: err instanceof Error ? err.message : String(err), manuale });
      manuale = false;
    }
    return stato;
  }

  function installa() {
    if (stato.stato !== "pronto") return false;
    autoUpdater.quitAndInstall(false, true);
    return true;
  }

  function avvia() {
    if (!abilitato) return;
    st(() => void verifica(false), CONTROLLO_AVVIO_MS);
    si(() => void verifica(false), CONTROLLO_PERIODICO_MS);
  }

  return { verifica, installa, avvia, stato: () => stato };
}

module.exports = { creaAggiornamenti, CONTROLLO_AVVIO_MS, CONTROLLO_PERIODICO_MS };
