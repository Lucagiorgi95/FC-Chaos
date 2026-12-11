// @ts-check
/**
 * Configurazione di electron-builder con firma del codice attivata solo
 * quando ci sono le credenziali (variabili d'ambiente / segreti della CI).
 * Senza credenziali la build resta non firmata ma funzionante.
 *
 * Windows, una delle due:
 *   - certificato .pfx/.p12: WIN_CSC_LINK (percorso, URL https o base64) + WIN_CSC_KEY_PASSWORD
 *   - Azure Trusted Signing: AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET +
 *     AZURE_TRUSTED_SIGNING_ENDPOINT, _ACCOUNT, _PROFILE, _PUBLISHER
 * macOS: CSC_LINK + CSC_KEY_PASSWORD (Developer ID Application), notarizzazione con
 *   APPLE_ID + APPLE_APP_SPECIFIC_PASSWORD + APPLE_TEAM_ID
 *   oppure APPLE_API_KEY + APPLE_API_KEY_ID + APPLE_API_ISSUER.
 * FC_CHAOS_FORCE_SIGNING=1 fa fallire la build se la firma non è possibile.
 */

/** @typedef {Record<string, string | undefined>} Env */

/** Variabili di firma: se vuote (segreto non impostato in CI) vanno eliminate, non passate come "". */
const VARIABILI_FIRMA = [
  "CSC_LINK",
  "CSC_KEY_PASSWORD",
  "WIN_CSC_LINK",
  "WIN_CSC_KEY_PASSWORD",
  "AZURE_TENANT_ID",
  "AZURE_CLIENT_ID",
  "AZURE_CLIENT_SECRET",
  "AZURE_TRUSTED_SIGNING_ENDPOINT",
  "AZURE_TRUSTED_SIGNING_ACCOUNT",
  "AZURE_TRUSTED_SIGNING_PROFILE",
  "AZURE_TRUSTED_SIGNING_PUBLISHER",
  "APPLE_ID",
  "APPLE_APP_SPECIFIC_PASSWORD",
  "APPLE_TEAM_ID",
  "APPLE_API_KEY",
  "APPLE_API_KEY_ID",
  "APPLE_API_ISSUER",
];

/** @param {Env} env */
function pulisciEnv(env) {
  for (const k of VARIABILI_FIRMA) if (env[k] !== undefined && env[k].trim() === "") delete env[k];
  return env;
}

/** @param {Env} env @param {string[]} chiavi */
const tutte = (env, chiavi) => chiavi.every((k) => !!env[k] && env[k].trim() !== "");

/** @param {Env} env */
function statoFirma(env) {
  const azure = tutte(env, [
    "AZURE_TENANT_ID",
    "AZURE_CLIENT_ID",
    "AZURE_CLIENT_SECRET",
    "AZURE_TRUSTED_SIGNING_ENDPOINT",
    "AZURE_TRUSTED_SIGNING_ACCOUNT",
    "AZURE_TRUSTED_SIGNING_PROFILE",
    "AZURE_TRUSTED_SIGNING_PUBLISHER",
  ]);
  const pfx = tutte(env, ["WIN_CSC_LINK"]) || tutte(env, ["CSC_LINK"]);
  return {
    /** Azure ha la precedenza sul certificato se sono configurati entrambi. */
    windows: azure ? "azure" : pfx ? "certificato" : "nessuna",
    mac: tutte(env, ["CSC_LINK"]) ? "certificato" : "nessuna",
    notarizzazione:
      tutte(env, ["APPLE_ID", "APPLE_APP_SPECIFIC_PASSWORD", "APPLE_TEAM_ID"]) ||
      tutte(env, ["APPLE_API_KEY", "APPLE_API_KEY_ID", "APPLE_API_ISSUER"]),
    obbligatoria: env.FC_CHAOS_FORCE_SIGNING === "1",
  };
}

/**
 * @param {Env} env
 * @returns {import("app-builder-lib").Configuration}
 */
function creaConfig(env) {
  const firma = statoFirma(env);
  return {
    appId: "app.fcchaos.desktop",
    productName: "FC Chaos",
    copyright: "© FC Chaos",
    directories: { output: "dist", buildResources: "packaging" },
    files: ["electron/**/*", "!electron/__tests__/**", "out/**/*", "package.json"],
    forceCodeSigning: firma.obbligatoria,
    win: {
      target: ["nsis"],
      icon: "packaging/icon.ico",
      signtoolOptions: { signingHashAlgorithms: ["sha256"] },
      ...(firma.windows === "azure"
        ? {
            azureSignOptions: {
              endpoint: /** @type {string} */ (env.AZURE_TRUSTED_SIGNING_ENDPOINT),
              codeSigningAccountName: /** @type {string} */ (env.AZURE_TRUSTED_SIGNING_ACCOUNT),
              certificateProfileName: /** @type {string} */ (env.AZURE_TRUSTED_SIGNING_PROFILE),
              publisherName: /** @type {string} */ (env.AZURE_TRUSTED_SIGNING_PUBLISHER),
            },
          }
        : {}),
    },
    nsis: {
      oneClick: false,
      allowToChangeInstallationDirectory: true,
      shortcutName: "FC Chaos",
    },
    mac: {
      // "zip" serve a electron-updater su macOS; "dmg" è per la prima installazione.
      target: ["dmg", "zip"],
      icon: "packaging/icon.png",
      category: "public.app-category.games",
      hardenedRuntime: true,
      gatekeeperAssess: false,
      entitlements: "packaging/entitlements.mac.plist",
      entitlementsInherit: "packaging/entitlements.mac.plist",
      notarize: firma.notarizzazione,
    },
    linux: { target: ["AppImage"], category: "Game", icon: "packaging/icon.png" },
    electronLanguages: ["it", "en-US"],
    compression: "maximum",
    asar: true,
    publish: [{ provider: "github", owner: "Lucagiorgi95", repo: "FC-Chaos", releaseType: "draft" }],
  };
}

module.exports = { creaConfig, statoFirma, pulisciEnv, VARIABILI_FIRMA };
