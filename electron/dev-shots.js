// @ts-check
/**
 * Solo sviluppo: con FC_CHAOS_SMOKE=1 e FC_CHAOS_SHOTS=<cartella> salva uno
 * screenshot di ogni vista (e della card generata) per la revisione grafica.
 * FC_CHAOS_SHOTS_SIZE=larghezzaxaltezza cambia la dimensione (es. 420x860).
 */
const fs = require("node:fs");
const path = require("node:path");

const attendi = (ms) => new Promise((r) => setTimeout(r, ms));

/** @param {import("electron").BrowserWindow} win @param {string} dir */
async function salvaScreenshot(win, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const misura = /^(\d+)x(\d+)$/.exec(process.env.FC_CHAOS_SHOTS_SIZE ?? "");
  if (misura) win.setContentSize(Number(misura[1]), Number(misura[2]));
  // Una finestra nascosta non viene ridisegnata: la mostriamo senza rubare il focus.
  win.showInactive();
  const wc = win.webContents;
  const scatta = async (nome) => {
    await attendi(900);
    const img = await wc.capturePage();
    fs.writeFileSync(path.join(dir, `${nome}.png`), img.toPNG());
  };
  const vai = (href) => wc.executeJavaScript(`document.querySelector('a[href="${href}"]')?.click()`);

  await attendi(1500);
  // L'app si apre sulla Dashboard: gli imprevisti si generano nel Generatore.
  await scatta("0-avvio");
  await vai("/generatore/");
  await attendi(900);
  // Profilo vuoto: due vincoli accettati per avere uno storico da mostrare.
  for (let i = 0; i < 2; i++) {
    await wc.executeJavaScript(
      "[...document.querySelectorAll('button')].find(b => /genera imprevisto/i.test(b.textContent))?.click()",
    );
    await attendi(2800);
    await wc.executeJavaScript(
      "[...document.querySelectorAll('button')].find(b => /accetta imprevisto/i.test(b.getAttribute('aria-label') ?? b.textContent))?.click()",
    );
    await attendi(600);
  }
  await scatta("1-generatore");
  await wc.executeJavaScript(
    "[...document.querySelectorAll('button')].find(b => /genera imprevisto/i.test(b.textContent))?.click()",
  );
  await attendi(3200);
  await scatta("2-card");
  for (const [href, nome] of [
    ["/rosa/", "3-rosa"],
    ["/regole/", "4-regole"],
    ["/imprevisti/", "5-imprevisti"],
    ["/storico/", "6-storico"],
  ]) {
    await vai(href);
    await scatta(nome);
  }

  // Società: carte coperte, rotazione durante il sorteggio, presidente in carica.
  await vai("/societa/");
  await scatta("7-societa-coperte");
  await wc.executeJavaScript(
    "[...document.querySelectorAll('button')].find(b => /sorteggia il presidente/i.test(b.textContent))?.click()",
  );
  await attendi(180);
  fs.writeFileSync(path.join(dir, "8-societa-rotazione.png"), (await wc.capturePage()).toPNG());
  await scatta("9-societa-sorteggiata");

  // Dashboard: riepilogo con il presidente in carica e i vincoli accettati.
  await vai("/");
  await scatta("10-dashboard");
}

module.exports = { salvaScreenshot };
