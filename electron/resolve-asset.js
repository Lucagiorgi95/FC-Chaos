// @ts-check
const path = require("node:path");

/**
 * Mappa il pathname di una richiesta app://fc-chaos/... su un file dentro
 * la cartella dell'export statico di Next.js (`out/`).
 *
 *  /                 → out/index.html
 *  /rosa/            → out/rosa/index.html
 *  /rosa             → out/rosa/index.html
 *  /_next/static/x.js → out/_next/static/x.js
 *
 * Restituisce null se il percorso esce dalla cartella radice (path traversal).
 *
 * @param {string} pathname  pathname URL (può essere percent-encoded)
 * @param {string} rootDir   percorso assoluto della cartella `out/`
 * @returns {string | null}
 */
function resolveAsset(pathname, rootDir) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes("\0")) return null;

  const root = path.resolve(rootDir);
  let rel = decoded.replace(/^\/+/, "");
  if (rel === "" || rel.endsWith("/")) rel += "index.html";
  else if (path.extname(rel) === "") rel += "/index.html";

  const full = path.resolve(root, rel);
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

module.exports = { resolveAsset };
