import type { NextConfig } from "next";

/**
 * FC Chaos gira interamente nel client (dati in LocalStorage, nessun backend),
 * quindi viene esportata come sito statico in `out/`:
 * - l'app Electron la serve da lì tramite il protocollo `app://`
 * - la stessa cartella può essere pubblicata come web app.
 *
 * Cache Components e Partial Prefetching non sono supportati con
 * `output: "export"`, per questo non sono attivi.
 */
const nextConfig: NextConfig = {
  output: "export",
  // /rosa → rosa/index.html: risoluzione dei file semplice per il protocollo app://
  trailingSlash: true,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
