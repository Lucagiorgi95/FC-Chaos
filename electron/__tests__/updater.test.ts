// @vitest-environment node
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";

type Stato = { stato: string; versione?: string; percentuale?: number; messaggio?: string; manuale?: boolean };
const require = createRequire(import.meta.url);
const { creaAggiornamenti, CONTROLLO_AVVIO_MS, CONTROLLO_PERIODICO_MS } = require("../updater.js") as {
  creaAggiornamenti: (o: object) => {
    verifica: (manuale?: boolean) => Promise<Stato>;
    installa: () => boolean;
    avvia: () => void;
    stato: () => Stato;
  };
  CONTROLLO_AVVIO_MS: number;
  CONTROLLO_PERIODICO_MS: number;
};
const pkg = require("../../package.json");
const { creaConfig } = require("../../packaging/signing.cjs") as { creaConfig: (env: object) => Record<string, unknown> & { files: string[]; publish: unknown } };

class FintoUpdater extends EventEmitter {
  autoDownload = false;
  autoInstallOnAppQuit = false;
  logger: unknown = "default";
  checkForUpdates = vi.fn(async () => {
    this.emit("checking-for-update");
    return null;
  });
  quitAndInstall = vi.fn();
}

function setup(abilitato = true) {
  const autoUpdater = new FintoUpdater();
  const inviati: Stato[] = [];
  const setTimeout = vi.fn();
  const setInterval = vi.fn();
  const agg = creaAggiornamenti({ autoUpdater, abilitato, invia: (s: Stato) => inviati.push(s), setTimeout, setInterval });
  return { autoUpdater, inviati, agg, setTimeout, setInterval };
}

describe("updater", () => {
  it("disattivato fuori dall'app installata: nessun controllo", async () => {
    const { autoUpdater, agg, setTimeout } = setup(false);
    agg.avvia();
    expect(await agg.verifica(true)).toEqual({ stato: "disattivato" });
    expect(autoUpdater.checkForUpdates).not.toHaveBeenCalled();
    expect(setTimeout).not.toHaveBeenCalled();
    expect(agg.installa()).toBe(false);
  });

  it("configura download e installazione automatici, con controlli all'avvio e periodici", () => {
    const { autoUpdater, agg, setTimeout, setInterval } = setup();
    expect(autoUpdater).toMatchObject({ autoDownload: true, autoInstallOnAppQuit: true, logger: null });
    agg.avvia();
    expect(setTimeout).toHaveBeenCalledWith(expect.any(Function), CONTROLLO_AVVIO_MS);
    expect(setInterval).toHaveBeenCalledWith(expect.any(Function), CONTROLLO_PERIODICO_MS);
  });

  it("ciclo completo: verifica → disponibile → download → pronto → installa", async () => {
    const { autoUpdater, agg, inviati } = setup();
    await agg.verifica(true);
    autoUpdater.emit("update-available", { version: "1.2.0" });
    autoUpdater.emit("download-progress", { percent: 41.6 });
    expect(agg.stato()).toEqual({ stato: "download", versione: "1.2.0", percentuale: 42, manuale: true });
    autoUpdater.emit("update-downloaded", { version: "1.2.0" });
    expect(inviati.map((s) => s.stato)).toEqual(["verifica", "disponibile", "download", "pronto"]);
    expect(inviati.every((s) => s.manuale)).toBe(true);

    // Con l'aggiornamento pronto non si riverifica.
    await agg.verifica(true);
    expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);

    expect(agg.installa()).toBe(true);
    expect(autoUpdater.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it("i controlli automatici non sono marcati come manuali", async () => {
    const { autoUpdater, agg, inviati } = setup();
    await agg.verifica();
    autoUpdater.emit("update-not-available");
    expect(inviati.at(-1)).toEqual({ stato: "aggiornato", manuale: false });
  });

  it("gli errori (evento o eccezione) diventano stato 'errore'", async () => {
    const { autoUpdater, agg } = setup();
    autoUpdater.emit("error", new Error("rete assente"));
    expect(agg.stato()).toMatchObject({ stato: "errore", messaggio: "rete assente" });

    autoUpdater.checkForUpdates.mockRejectedValueOnce(new Error("404"));
    expect(await agg.verifica(true)).toEqual({ stato: "errore", messaggio: "404", manuale: true });
    expect(agg.installa()).toBe(false);
  });
});

describe("configurazione di pubblicazione", () => {
  it("electron-updater è una dipendenza runtime (finisce nel pacchetto)", () => {
    expect(pkg.dependencies["electron-updater"]).toBeDefined();
    expect(pkg.devDependencies["electron-updater"]).toBeUndefined();
  });

  it("pubblica su GitHub Releases e include preload e updater", () => {
    const config = creaConfig({});
    expect(config.publish).toEqual([expect.objectContaining({ provider: "github", owner: "Lucagiorgi95", repo: "FC-Chaos" })]);
    expect(config.files).toContain("electron/**/*");
    expect(pkg.build).toBeUndefined(); // la configurazione vive in packaging/
  });
});
