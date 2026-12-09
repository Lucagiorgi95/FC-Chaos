# FC Chaos

App desktop (Electron) e web responsive che genera **imprevisti** per la Modalità Carriera dei videogiochi di calcio: calciomercato, pre-partita, società & finanze, spogliatoio & infortuni.

## Funzionalità

- **Multi-carriera**: crea, rinomina, elimina e cambia carriera. Ogni carriera ha la sua rosa e il suo storico; il catalogo imprevisti è condiviso.
- **La Mia Rosa**: giocatori con ruolo (POR/DIF/CEN/ATT), OVR, età e disponibilità. Importazione rapida da testo (`Nome, Ruolo, Età, OVR`) con errori segnalati riga per riga.
- **Imprevisti**: editor con pulsanti rapidi per i tag dinamici e anteprima.
- **Generatore**: filtro solo per categoria. La gravità viene estratta con pesi **Bassa 65 · Media 27 · Catastrofica 8**, normalizzati sulle gravità presenti nella categoria. Card "Breaking News" con animazione slot, tag risolti evidenziati, *Risorteggia giocatore*, *Accetta* e *Scarta*.
- **Storico & Vincoli**: vincoli accettati, con stato In Corso / Completato.
- **Backup JSON**: esporta e importa l'intero stato (menu "Backup dati").

### Tag dinamici

| Tag | Risoluzione |
| --- | --- |
| `{GIOCATORE}` | Giocatore disponibile casuale (fallback: tutta la rosa) |
| `{TITOLARE}` | Uno dei primi 11 per OVR |
| `{GIOVANE}` | Under 21, preferendo i disponibili (fallback: `{GIOCATORE}` con avviso) |
| `{CIFRA_M}` | Intero tra 5 e 50 + `M €` |
| `{PARTITE}` | Intero tra 1 e 5 |

## Stack

Next.js 16 (App Router) · TypeScript strict · Tailwind CSS v4 · shadcn/ui (Base UI) · Lucide · Framer Motion · Zustand (`persist` su LocalStorage) · Vitest + React Testing Library.

## App desktop (Electron)

FC Chaos è un'app desktop Electron. L'interfaccia Next.js viene esportata come sito statico (`out/`) e il processo principale (`electron/main.js`) la serve tramite il protocollo `app://fc-chaos`. L'origine è fissa, quindi i dati in LocalStorage restano salvati tra un avvio e l'altro.

Sicurezza: `contextIsolation`, `sandbox`, niente `nodeIntegration`, nessun permesso del browser concesso. I link esterni si aprono nel browser di sistema. Il protocollo blocca il path traversal.

```bash
npm run electron:dev    # Next dev server + finestra Electron con hot reload
npm run electron:start  # build statica e avvio in Electron
npm run dist            # installer (Windows: NSIS) in dist/
npm run dist:dir        # solo cartella non installata: dist/win-unpacked/FC Chaos.exe
```

La stessa cartella `out/` può essere pubblicata anche come sito web statico.

## Script

```bash
npm install
npm run dev        # solo interfaccia nel browser su http://localhost:3000
npm test           # suite Vitest
npm run typecheck  # next typegen + tsc --noEmit
npm run lint
npm run build      # export statico in out/
```

## Struttura

```
src/
  types/index.ts            modello dati
  lib/chaos-engine.ts       estrazione ponderata + parser/resolver dei tag (puro, RNG iniettabile)
  lib/roster-parser.ts      parser del bulk import
  lib/validation.ts         validazione runtime (backup JSON)
  lib/seed.ts               12 imprevisti di esempio + rosa demo di fantasia
  store/useChaosStore.ts    store Zustand persistito (skipHydration + rehydrate dopo il mount)
  components/               shell, viste (generator, roster, events, history), UI
  app/(app)/                route: / · /rosa · /imprevisti · /storico
electron/
  main.js                   processo principale (finestra, protocollo app://, sicurezza)
  resolve-asset.js          mappatura URL → file dell'export statico
```

Tutti i dati restano nel browser (LocalStorage). Non c'è alcun backend.
