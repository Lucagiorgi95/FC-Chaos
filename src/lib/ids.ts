/**
 * Generatore di id univoci. `crypto.randomUUID` esiste solo nei contesti
 * sicuri (HTTPS/localhost): sulla LAN via http serve un fallback.
 */
export function nuovoId(prefisso = ""): string {
  const c = globalThis.crypto;
  const core =
    c && typeof c.randomUUID === "function"
      ? c.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefisso ? `${prefisso}_${core}` : core;
}
