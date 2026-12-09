// @ts-check
/**
 * Preload (sandbox): espone al renderer solo un'API minima per gli
 * aggiornamenti e la versione dell'app. Nessun accesso a Node.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fcChaos", {
  versione: () => ipcRenderer.invoke("app:versione"),
  aggiornamenti: {
    stato: () => ipcRenderer.invoke("aggiornamenti:stato"),
    verifica: () => ipcRenderer.invoke("aggiornamenti:verifica"),
    installa: () => ipcRenderer.invoke("aggiornamenti:installa"),
    /** @param {(stato: unknown) => void} cb */
    onStato: (cb) => {
      /** @param {unknown} _e @param {unknown} s */
      const listener = (_e, s) => cb(s);
      ipcRenderer.on("aggiornamenti:stato", listener);
      return () => ipcRenderer.removeListener("aggiornamenti:stato", listener);
    },
  },
});
