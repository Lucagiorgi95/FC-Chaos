// @ts-check
// `npm run signing:check`: mostra quale firma verrà applicata con le variabili attuali.
const { statoFirma, pulisciEnv } = require("./signing.cjs");

const s = statoFirma(pulisciEnv({ ...process.env }));
const etichette = { azure: "Azure Trusted Signing", certificato: "certificato .pfx/.p12", nessuna: "NESSUNA (build non firmata)" };
console.log(`Windows:         ${etichette[s.windows]}`);
console.log(`macOS:           ${s.mac === "certificato" ? "Developer ID (CSC_LINK)" : etichette.nessuna}`);
console.log(`Notarizzazione:  ${s.notarizzazione ? "sì" : "no"}`);
console.log(`Firma obbligatoria (FC_CHAOS_FORCE_SIGNING): ${s.obbligatoria ? "sì" : "no"}`);
