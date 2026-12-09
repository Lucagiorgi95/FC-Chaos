// @vitest-environment node
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

type Env = Record<string, string | undefined>;
type Config = {
  forceCodeSigning: boolean;
  win: { azureSignOptions?: Record<string, string>; signtoolOptions: object };
  mac: { notarize: boolean; hardenedRuntime: boolean; entitlements: string; target: string[] };
  directories: { buildResources: string };
};
const require = createRequire(import.meta.url);
const { creaConfig, statoFirma, pulisciEnv, VARIABILI_FIRMA } = require("../signing.cjs") as {
  creaConfig: (env: Env) => Config;
  statoFirma: (env: Env) => { windows: string; mac: string; notarizzazione: boolean; obbligatoria: boolean };
  pulisciEnv: (env: Env) => Env;
  VARIABILI_FIRMA: string[];
};

const AZURE: Env = {
  AZURE_TENANT_ID: "t",
  AZURE_CLIENT_ID: "c",
  AZURE_CLIENT_SECRET: "s",
  AZURE_TRUSTED_SIGNING_ENDPOINT: "https://weu.codesigning.azure.net",
  AZURE_TRUSTED_SIGNING_ACCOUNT: "fcchaos",
  AZURE_TRUSTED_SIGNING_PROFILE: "public",
  AZURE_TRUSTED_SIGNING_PUBLISHER: "Mario Rossi",
};

describe("firma del codice", () => {
  it("senza credenziali: build non firmata ma valida, nessuna firma obbligatoria", () => {
    expect(statoFirma({})).toEqual({ windows: "nessuna", mac: "nessuna", notarizzazione: false, obbligatoria: false });
    const c = creaConfig({});
    expect(c.forceCodeSigning).toBe(false);
    expect(c.win.azureSignOptions).toBeUndefined();
    expect(c.mac.notarize).toBe(false);
  });

  it("certificato .pfx su Windows", () => {
    expect(statoFirma({ WIN_CSC_LINK: "cert.pfx", WIN_CSC_KEY_PASSWORD: "x" }).windows).toBe("certificato");
  });

  it("Azure Trusted Signing solo con tutte le variabili, e ha la precedenza sul .pfx", () => {
    const c = creaConfig({ ...AZURE, WIN_CSC_LINK: "cert.pfx" });
    expect(c.win.azureSignOptions).toEqual({
      endpoint: AZURE.AZURE_TRUSTED_SIGNING_ENDPOINT,
      codeSigningAccountName: "fcchaos",
      certificateProfileName: "public",
      publisherName: "Mario Rossi",
    });
    const incompleto = { ...AZURE, AZURE_CLIENT_SECRET: undefined };
    expect(creaConfig(incompleto).win.azureSignOptions).toBeUndefined();
  });

  it("notarizzazione macOS con Apple ID o con API key, Hardened Runtime sempre attivo", () => {
    expect(creaConfig({ APPLE_ID: "a", APPLE_APP_SPECIFIC_PASSWORD: "p", APPLE_TEAM_ID: "T" }).mac.notarize).toBe(true);
    expect(creaConfig({ APPLE_API_KEY: "k.p8", APPLE_API_KEY_ID: "i", APPLE_API_ISSUER: "u" }).mac.notarize).toBe(true);
    expect(creaConfig({ APPLE_ID: "a" }).mac.notarize).toBe(false);
    const c = creaConfig({});
    expect(c.mac.hardenedRuntime).toBe(true);
    expect(c.mac.target).toContain("zip");
  });

  it("FC_CHAOS_FORCE_SIGNING=1 rende la firma obbligatoria", () => {
    expect(creaConfig({ FC_CHAOS_FORCE_SIGNING: "1" }).forceCodeSigning).toBe(true);
  });

  it("i segreti vuoti della CI vengono rimossi invece di essere passati come stringa vuota", () => {
    const env: Env = { CSC_LINK: "", WIN_CSC_KEY_PASSWORD: "  ", APPLE_ID: "a", ALTRO: "" };
    pulisciEnv(env);
    expect(env).toEqual({ APPLE_ID: "a", ALTRO: "" });
    expect(VARIABILI_FIRMA).toContain("WIN_CSC_LINK");
  });

  it("le risorse di build sono versionate (non nella cartella build/ ignorata da git)", () => {
    const c = creaConfig({});
    const plist = readFileSync(path.join(__dirname, "..", path.basename(c.mac.entitlements)), "utf8");
    expect(c.directories.buildResources).toBe("packaging");
    expect(plist).toContain("com.apple.security.cs.allow-jit");
  });
});
