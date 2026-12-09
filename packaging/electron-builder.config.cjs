// @ts-check
// Punto d'ingresso per electron-builder (--config). La logica è in signing.cjs.
const { creaConfig, pulisciEnv } = require("./signing.cjs");

module.exports = creaConfig(pulisciEnv(process.env));
