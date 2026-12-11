// @ts-check
/**
 * FC Chaos — processo principale Electron.
 *
 * In produzione serve l'export statico di Next.js (`out/`) tramite il
 * protocollo privilegiato `app://fc-chaos`: l'origine è stabile, quindi
 * LocalStorage (dove vivono carriere, rose e imprevisti) persiste tra gli avvii.
 * In sviluppo carica il dev server indicato da ELECTRON_START_URL.
 */
const { app, BrowserWindow, ipcMain, net, protocol, shell, session } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { resolveAsset } = require("./resolve-asset");
const { creaAggiornamenti } = require("./updater");

const SCHEME = "app";
const HOST = "fc-chaos";
const APP_ORIGIN = `${SCHEME}://${HOST}`;
const OUT_DIR = path.join(__dirname, "..", "out");
const DEV_URL = process.env.ELECTRON_START_URL;
/** Avvio di verifica: carica la pagina, stampa il titolo ed esce. */
const SMOKE = process.env.FC_CHAOS_SMOKE === "1";
// Gli screenshot di sviluppo usano un profilo usa e getta: i dati veri non vengono mai toccati.
if (process.env.FC_CHAOS_SHOTS) app.setPath("userData", path.join(process.env.FC_CHAOS_SHOTS, ".profilo"));

/** I pulsanti nativi stanno sopra il contenuto: stesso colore di --background (globals.css). */
const ALTEZZA_BARRA = 36;
/** @type {Partial<Electron.BrowserWindowConstructorOptions>} */
const BARRA_TITOLO =
  process.platform === "darwin"
    ? { titleBarStyle: "hiddenInset", titleBarOverlay: { height: ALTEZZA_BARRA }, trafficLightPosition: { x: 14, y: 11 } }
    : {
        titleBarStyle: "hidden",
        titleBarOverlay: { color: "#08090c", symbolColor: "#8a90a0", height: ALTEZZA_BARRA },
      };

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: false },
  },
]);

// Una sola istanza: un secondo avvio riporta in primo piano la finestra esistente.
if (!SMOKE && !app.requestSingleInstanceLock()) {
  app.quit();
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function registerAppProtocol() {
  protocol.handle(SCHEME, async (request) => {
    const { host, pathname } = new URL(request.url);
    if (host !== HOST) return new Response("Not found", { status: 404 });

    const file = resolveAsset(pathname, OUT_DIR);
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return net.fetch(pathToFileURL(file).toString());
    }
    const notFound = path.join(OUT_DIR, "404.html");
    if (fs.existsSync(notFound)) {
      const body = await fs.promises.readFile(notFound);
      return new Response(body, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
    }
    return new Response("Not found", { status: 404 });
  });
}

/** Solo l'app stessa può essere caricata nella finestra; il resto va al browser di sistema. */
function isInternal(url) {
  return url.startsWith(`${APP_ORIGIN}/`) || (DEV_URL !== undefined && url.startsWith(DEV_URL));
}

function openExternalSafely(url) {
  try {
    const { protocol: p } = new URL(url);
    if (p === "https:" || p === "http:") void shell.openExternal(url);
  } catch {
    /* URL non valido: ignorato */
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 380,
    minHeight: 600,
    show: false,
    title: "FC Chaos",
    backgroundColor: "#08090c",
    // Su Windows/macOS l'app impacchettata usa già l'icona dell'eseguibile; serve a sviluppo e Linux.
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    // Barra del titolo integrata nel tema scuro: i pulsanti nativi restano,
    // il renderer disegna la zona trascinabile (.app-titlebar).
    ...BARRA_TITOLO,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "preload.js"),
      spellcheck: false,
      // Cache del bytecode V8 anche per gli script "freddi": avvii successivi più rapidi.
      v8CacheOptions: "bypassHeatCheck",
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternalSafely(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isInternal(url)) {
      event.preventDefault();
      openExternalSafely(url);
    }
  });

  if (SMOKE) {
    mainWindow.webContents.once("did-finish-load", async () => {
      const title = await mainWindow?.webContents.executeJavaScript("document.title");
      const html = await mainWindow?.webContents.executeJavaScript(
        "new Promise(r => setTimeout(() => r(document.querySelector('main')?.innerText.slice(0, 200) ?? ''), 1500))",
      );
      console.log(`[smoke] title=${title}`);
      const ponte = await mainWindow?.webContents.executeJavaScript(
        "typeof window.fcChaos?.aggiornamenti?.verifica + ' ' + typeof window.require",
      );
      console.log(`[smoke] bridge=${ponte}`);
      const barra = await mainWindow?.webContents.executeJavaScript(
        "getComputedStyle(document.querySelector('.app-titlebar')).height",
      );
      console.log(`[smoke] titlebar=${barra}`);
      console.log(`[smoke] main=${JSON.stringify(html)}`);
      if (process.env.FC_CHAOS_SHOTS && mainWindow) {
        await require("./dev-shots").salvaScreenshot(mainWindow, process.env.FC_CHAOS_SHOTS);
        app.exit(0);
        return;
      }
      // Navigazione client-side verso un'altra vista.
      const rosa = await mainWindow?.webContents.executeJavaScript(
        "document.querySelector('a[href^=\"/rosa\"]')?.click();" +
          "new Promise(r => setTimeout(() => r(location.pathname + ' | ' + (document.querySelector('h1')?.innerText ?? '')), 2000))",
      );
      console.log(`[smoke] nav=${rosa}`);
      app.exit(0);
    });
    mainWindow.webContents.once("did-fail-load", (_e, code, desc) => {
      console.error(`[smoke] load failed ${code} ${desc}`);
      app.exit(1);
    });
  } else {
    mainWindow.once("ready-to-show", () => mainWindow?.show());
  }

  void mainWindow.loadURL(DEV_URL ?? `${APP_ORIGIN}/`);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/**
 * Le chiamate IPC sono accettate solo dalle pagine dell'app.
 * @param {Electron.IpcMainInvokeEvent} event
 */
function daApp(event) {
  const url = event.senderFrame?.url ?? "";
  return isInternal(url);
}

function registraIpc() {
  // Gli aggiornamenti funzionano solo nell'app installata (non in sviluppo né nello smoke test).
  const abilitato = app.isPackaged && !SMOKE && process.env.FC_CHAOS_NO_UPDATES !== "1";
  const aggiornamenti = creaAggiornamenti({
    autoUpdater: abilitato ? require("electron-updater").autoUpdater : new (require("node:events").EventEmitter)(),
    abilitato,
    invia: (stato) => mainWindow?.webContents.send("aggiornamenti:stato", stato),
  });

  ipcMain.handle("app:versione", (e) => (daApp(e) ? app.getVersion() : null));
  ipcMain.handle("aggiornamenti:stato", (e) => (daApp(e) ? aggiornamenti.stato() : null));
  ipcMain.handle("aggiornamenti:verifica", (e) => (daApp(e) ? aggiornamenti.verifica(true) : null));
  ipcMain.handle("aggiornamenti:installa", (e) => (daApp(e) ? aggiornamenti.installa() : false));
  aggiornamenti.avvia();
}

app.on("second-instance", () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  // Nessun permesso del browser (camera, notifiche, geolocalizzazione…) è necessario.
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, callback) => callback(false));
  registerAppProtocol();
  registraIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
