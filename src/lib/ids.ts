/** Id univoco (l'app gira sempre in un contesto sicuro: app:// o localhost). */
export function nuovoId(prefisso = ""): string {
  const core = crypto.randomUUID();
  return prefisso ? `${prefisso}_${core}` : core;
}
