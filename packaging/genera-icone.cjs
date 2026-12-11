// @ts-check
// Genera le icone dell'app da packaging/icon.svg.
// Uso: node packaging/genera-icone.cjs
//   packaging/icon.png  1024px  → electron-builder (Windows, macOS, Linux)
//   packaging/icon.ico  16–256  → installer/exe Windows
//   electron/icon.png   512px   → icona della finestra (sviluppo e Linux)
//   src/app/icon.png    256px   → favicon Next
//   src/app/apple-icon.png 180px
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const radice = path.join(__dirname, "..");
const svg = fs.readFileSync(path.join(__dirname, "icon.svg"));

/** @param {number} lato */
const png = (lato) => sharp(svg, { density: 300 }).resize(lato, lato).png({ compressionLevel: 9 }).toBuffer();

/** ICO con immagini PNG incorporate (supportato da Windows Vista in poi). @param {Buffer[]} immagini @param {number[]} lati */
function ico(immagini, lati) {
  const testa = Buffer.alloc(6 + 16 * immagini.length);
  testa.writeUInt16LE(0, 0);
  testa.writeUInt16LE(1, 2);
  testa.writeUInt16LE(immagini.length, 4);
  let offset = testa.length;
  immagini.forEach((img, i) => {
    const e = 6 + 16 * i;
    testa.writeUInt8(lati[i] >= 256 ? 0 : lati[i], e);
    testa.writeUInt8(lati[i] >= 256 ? 0 : lati[i], e + 1);
    testa.writeUInt16LE(1, e + 4);
    testa.writeUInt16LE(32, e + 6);
    testa.writeUInt32LE(img.length, e + 8);
    testa.writeUInt32LE(offset, e + 12);
    offset += img.length;
  });
  return Buffer.concat([testa, ...immagini]);
}

(async () => {
  const scrivi = (/** @type {string} */ rel, /** @type {Buffer} */ dati) => {
    fs.writeFileSync(path.join(radice, rel), dati);
    console.log(`✓ ${rel}`);
  };
  scrivi("packaging/icon.png", await png(1024));
  const lati = [16, 24, 32, 48, 64, 128, 256];
  scrivi("packaging/icon.ico", ico(await Promise.all(lati.map(png)), lati));
  scrivi("electron/icon.png", await png(512));
  scrivi("src/app/icon.png", await png(256));
  scrivi("src/app/apple-icon.png", await png(180));
})();
