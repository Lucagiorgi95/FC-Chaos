# FC Chaos

App desktop (Electron) che genera **imprevisti** per la Modalità Carriera dei videogiochi di calcio: calciomercato, partita & spogliatoio, società & finanze.

## Funzionalità

- **Dashboard**: la pagina che si apre all'avvio, con il riepilogo della carriera attiva in un colpo d'occhio: presidente in carica (ritratto, vincoli, mandato, se si può cambiare), campionato con stelle dello staff e stipendio massimo, rosa, vincoli in corso, ultimi imprevisti e catalogo. Ogni riquadro porta alla sua pagina.
- **Multi-carriera**: crea (scegliendo il campionato di partenza), rinomina, elimina e cambia carriera. Ogni carriera ha la sua rosa e il suo storico; il catalogo imprevisti è condiviso.
- **La Mia Rosa**: giocatori con ruolo (POR/DIF/CEN/ATT), OVR, età e disponibilità. Importazione rapida da testo (`Nome, Ruolo, Età, OVR`) con errori segnalati riga per riga.
- **Regole**: nella pagina **Regole** scegli il campionato della carriera. Da lì dipendono:
  - le stelle di osservatori e preparatori, al massimo: **Serie A 4–5 · Serie B 3–4 · Serie C 2–3 · Serie D 1–2**;
  - lo stipendio massimo per singolo giocatore: **Serie A nessun limite · Serie B 15.000 € · Serie C 5.000 € · Serie D 1.500 €** a settimana;
  - le cifre degli imprevisti (`{CIFRA_M}`, `{STIPENDIO}`), calibrate sull'importanza del campionato.
- **Società**: un presidente alla volta per carriera, sorteggiato tra le 3 carte del campionato (vedi [Presidenti](#presidenti)).
- **Imprevisti**: editor con pulsanti rapidi per i tag dinamici e anteprima. **Import da CSV** con anteprima, errori per riga e duplicati saltati; export del catalogo in CSV.
- **Generatore**: filtro solo per categoria. La gravità viene estratta con pesi **Bassa 65 · Media 27 · Catastrofica 8**, normalizzati sulle gravità presenti nella categoria. Card "Breaking News" con animazione slot, tag risolti evidenziati, *Risorteggia giocatore*, *Accetta* e *Scarta*. Un imprevisto accettato esce dal mazzo finché il suo vincolo è *In Corso*: torna estraibile solo dopo averlo segnato come *Completato* nello storico.
- **Pacchetti a tema**: in **Imprevisti → Pacchetti** puoi installare con un clic *Neopromossa*, *Big europea* e *Club in crisi* (11 imprevisti ciascuno, con catene già collegate). Reinstallare aggiunge solo quelli mancanti senza toccare le tue modifiche. Rimuovere un pacchetto elimina i suoi imprevisti e le conseguenze in arrivo, non lo storico.
- **Catene di eventi**: un imprevisto può sbloccarne un altro quando viene accettato o completato, con la probabilità che scegli. Il seguito ricorda i giocatori coinvolti.
- **Storico & Vincoli**: vincoli accettati, con stato In Corso / Completato.
- **Backup JSON**: esporta e importa l'intero stato (menu "Backup dati").

### Tag dinamici

| Tag | Risoluzione |
| --- | --- |
| `{GIOCATORE}` | Giocatore disponibile casuale (fallback: tutta la rosa) |
| `{TITOLARE}` | Uno dei primi 11 per OVR |
| `{GIOVANE}` | Under 21, preferendo i disponibili (fallback: `{GIOCATORE}` con avviso) |
| `{CIFRA_M}` | Cifra in base al campionato: Serie A 5–50M €, Serie B 1–10M €, Serie C 100K–1M €, Serie D 10K–100K € |
| `{STIPENDIO}` | Stipendio settimanale in base al campionato, mai sopra il tetto: Serie A 20.000–200.000 €, Serie B 5.000–15.000 €, Serie C 1.500–5.000 €, Serie D 300–1.500 € (es. `1.500 € a settimana`) |
| `{PARTITE}` | Sempre 1: gli imprevisti partita durano al massimo una partita |

I tag funzionano anche nel **titolo**: prendono lo stesso valore che hanno nella descrizione (es. *Assalto finale per {TITOLARE}*).

Le durate in partite sono riportate a una sola: "nelle prossime {PARTITE} partite" diventa "nella prossima partita". Negli imprevisti *Partita & Spogliatoio* vale anche per i numeri scritti a mano ("per 3 partite").

Se un tag compare più volte nello stesso imprevisto (es. `{GIOCATORE} litiga con {GIOCATORE}`), l'app sceglie giocatori diversi quando la rosa lo permette. I tag scritti in modo diverso, come `{ALLENATORE}`, restano testo normale.

### Catene di eventi

Nel form di un imprevisto, la sezione **Catena di eventi** permette di collegare un **seguito**:

- **Si attiva quando il vincolo è…** *Accettato* (subito, nel Generatore) oppure *Completato* (quando lo spunti nello Storico; il dado si tira una volta sola).
- **Probabilità %**: da 1 a 100.
- **Solo come seguito**: l'imprevisto non esce mai a caso, arriva solo da una catena.

Quando la catena scatta, il seguito compare nel Generatore sotto **Conseguenze in arrivo**. Con *Rivela* lo vedi subito, senza estrazione. Il seguito **eredita i giocatori**: un `{TITOLARE}` che riceve un'offerta sarà lo stesso `{GIOCATORE}` che poi chiede la cessione, se è ancora in rosa. Se scarti una conseguenza, esce dalla coda.

Esempio: *Offerta per {TITOLARE}* → (all'accettazione, 40%) → *{GIOCATORE} chiede la cessione* (solo seguito).

## Presidenti

Nella pagina **Società** ogni campionato ha 3 presidenti: uno **Negativo**, uno **Neutro** e uno **Positivo**. Ne è in carica uno alla volta e le sue regole si sommano a quelle del campionato (pagina Regole e tag `{STIPENDIO}`).

| Carattere | Mercato | Stipendi | Rinnovi |
| --- | --- | --- | --- |
| Negativo | Solo prestiti | Bloccati sotto il tetto di lega, su tutta la rosa | Solo nell'ultimo anno di contratto |
| Neutro | Acquisti liberi con un massimo per finestra | Liberi fino al tetto di lega | Solo nell'ultimo anno di contratto |
| Positivo | Acquisti liberi | Liberi fino al tetto di lega | In più, alcuni rinnovi anticipati a stagione |

Il budget di mercato non è mai toccato dai presidenti.

- **Campionato di partenza**: finché non c'è un presidente lo scegli liberamente, alla creazione della carriera o nella pagina Società. Dal primo sorteggio in poi cambia con promozioni e retrocessioni.
- **Sorteggio**: il primo, e quello dopo un cambio di campionato, è tra 3 carte (1 su 3). Il re-roll nello stesso campionato esclude il presidente in carica (1 su 2).
- **Cambio**: ogni carta ha le sue condizioni (`change_rules`): stagioni minime di mandato, attesa dopo un cambio, obiettivo di classifica, promozione/retrocessione. Finché non sono rispettate il sorteggio è bloccato e la pagina dice perché; il presidente resta in carica anche dopo una promozione o retrocessione.
- **Chiudi stagione**: registra la posizione finale e l'eventuale promozione o retrocessione, che aggiorna da sola il campionato della carriera. Anche cambiare campionato dalla pagina Regole conta come cambio di categoria.
- **Stipendi bloccati**: quando arriva un presidente che blocca gli stipendi, nello Storico compare un vincolo: chi guadagna di più tiene il contratto fino al rinnovo o alla cessione, ma nessun acquisto o rinnovo può superare il blocco. Quando il presidente se ne va il vincolo si completa e si torna liberi fino al tetto di lega (o al blocco del nuovo presidente).
- **Trattative in corso**: gli affari già chiusi restano validi; le regole del nuovo presidente valgono dalla trattativa successiva.

Le 12 carte sono in [`src/config/presidenti.json`](src/config/presidenti.json): nomi, testi e valori sono **segnaposto** da sostituire e tarare. Ogni carta ha un ritratto in stile cartoon 3D (`portrait`, es. `/presidenti/A-neg-01.jpg` in `public/`): puoi sostituirlo con un'immagine quadrata SVG, PNG, JPG o WebP (i prompt per generarli con un'IA di immagini sono in [`src/config/presidenti-ritratti-prompt.md`](src/config/presidenti-ritratti-prompt.md)); se manca, la carta mostra le iniziali. Il file è validato all'avvio (un presidente per carattere in ogni lega, stipendio bloccato strettamente sotto il tetto di lega, nessun vincolo fuori da `transfers`, `salary`, `renewals`).

## Creare imprevisti con un file CSV

In **Imprevisti → Importa CSV** puoi caricare (o trascinare) un file `.csv`. Prima dell'importazione l'app mostra quali righe verranno aggiunte, quali hanno errori e quali sono già nel catalogo.

### Formato

| Colonna | Obbligatoria | Valori ammessi |
| --- | --- | --- |
| `titolo` | sì | Testo breve, max 60 caratteri |
| `descrizione` | sì | Testo con i tag dinamici, max 400 caratteri |
| `categoria` | sì | `Calciomercato` · `Partita & Spogliatoio` · `Società & Finanze` (vanno bene anche `Mercato`, `Partita`, `Spogliatoio`, `Società`; le vecchie `Pre-Partita` e `Spogliatoio & Infortuni` confluiscono in `Partita & Spogliatoio`) |
| `gravita` | sì | `Bassa` · `Media` · `Catastrofica` |
| `seguito` | no | **Titolo** dell'imprevisto successivo della catena (nello stesso file o già nel catalogo) |
| `attivazione` | no | `accettazione` · `completamento` (predefinito: completamento) |
| `probabilita` | no | Intero 1–100, anche con `%` (predefinito: 100) |
| `solo_seguito` | no | `sì` se l'imprevisto deve arrivare solo da una catena |

Regole:
- La prima riga è l'intestazione. L'ordine delle colonne è libero; maiuscole e accenti non contano (`Gravità` va bene).
- Il separatore può essere la virgola `,` o il punto e virgola `;`: Excel in italiano salva con `;`.
- Se un campo contiene il separatore, va racchiuso tra virgolette: `"Testo, con virgola"`. Le virgolette dentro un campo si raddoppiano: `""`.
- Salva il file in **UTF-8**, altrimenti le lettere accentate si rovinano. In Excel: *Salva con nome → CSV UTF-8*.
- Le righe con lo stesso titolo e la stessa descrizione di un imprevisto già presente vengono saltate.

Ricorda come funziona la gravità: decide la **rarità** (Bassa 65%, Media 27%, Catastrofica 8%). Per un mazzo equilibrato tieni circa 50% Bassa, 35% Media e 15% Catastrofica.

### Modello

Il modello è nel file [`public/modello-imprevisti.csv`](public/modello-imprevisti.csv) e si scarica anche dall'app (*Importa CSV → Scarica modello*):

```csv
titolo,descrizione,categoria,gravita
Offerta indecente,"Un club rivale offre {CIFRA_M} per {TITOLARE}: se l'offerta arriva davvero, sei obbligato ad accettarla.",Calciomercato,Media
Febbre prima del match,{GIOCATORE} si sveglia con la febbre: non può essere convocato per la prossima partita.,Partita & Spogliatoio,Bassa
Bilancio in rosso,Il presidente impone di vendere giocatori per almeno {CIFRA_M} entro la prossima finestra di mercato.,Società & Finanze,Catastrofica
Il giovane scalpita,"{GIOVANE} chiede spazio, altrimenti chiederà la cessione: deve giocare almeno 30 minuti nella prossima partita.",Partita & Spogliatoio,Bassa
```

Con *Esporta catalogo attuale* ottieni il catalogo intero nello stesso formato: puoi modificarlo in Excel e reimportarlo, o passarlo a un amico.

### Prompt per generare imprevisti con un'IA

Copia il prompt in un assistente IA (Claude, ChatGPT…), cambia il numero e il tema se vuoi, poi salva la risposta come `imprevisti.csv` e importala.

````text
Sei un game designer esperto della Modalità Carriera dei videogiochi di calcio.
Crea 20 nuovi "imprevisti" per una app che li estrae a caso durante la carriera.
Ogni imprevisto è un vincolo concreto che il giocatore deve rispettare nel gioco
(chi far giocare, chi vendere, quanto spendere…).

FORMATO DI USCITA
- Rispondi SOLO con un blocco CSV, senza testo prima o dopo.
- Prima riga esattamente: titolo,descrizione,categoria,gravita
- Separatore virgola. Racchiudi tra virgolette doppie ogni campo che contiene una virgola.
- titolo: massimo 60 caratteri, incisivo, stile titolo di giornale sportivo.
  Può contenere un tag, purché lo stesso tag sia anche nella descrizione.
- descrizione: massimo 400 caratteri, in italiano, una o due frasi.
  Deve dire chiaramente cosa fare, per quanto tempo e/o con quale cifra,
  in modo verificabile dentro il gioco.
- categoria: uno di Calciomercato | Partita & Spogliatoio | Società & Finanze
- gravita: uno di Bassa | Media | Catastrofica

TAG DINAMICI (usali scritti esattamente così, con le graffe; l'app li sostituisce):
- {GIOCATORE}  un giocatore disponibile a caso della rosa
- {TITOLARE}   uno dei primi 11 della rosa per valutazione
- {GIOVANE}    un giocatore Under 21
- {CIFRA_M}    una cifra di mercato o bilancio adatta al campionato (scrivi solo il tag, non aggiungere "€" o "milioni")
- {STIPENDIO}  uno stipendio settimanale adatto al campionato, es. per tagli del monte ingaggi (scrivi solo il tag)
Non inventare altri tag. Almeno 2 imprevisti su 3 devono usare almeno un tag.

GRAVITÀ
- Bassa: fastidio gestibile (circa 50% degli imprevisti).
- Media: costringe a cambiare formazione o budget (circa 35%).
- Catastrofica: evento raro che sconvolge la stagione, es. cessione forzata
  di un titolare, blocco del mercato, crisi societaria (circa 15%).

REGOLE
- Gli imprevisti "Partita & Spogliatoio" durano al massimo una partita:
  scrivi sempre "nella prossima partita".
- Distribuisci gli imprevisti in modo equilibrato tra le 3 categorie.
- Niente nomi di calciatori, club o persone reali.
- Niente vincoli impossibili da verificare nel gioco.
- Varia situazioni e tono: realistici, a volte ironici.
- Non ripetere questi imprevisti già presenti: [incolla qui i titoli che hai già, oppure cancella questa riga]
````

Consigli:
- Per una carriera a tema, aggiungi al prompt per esempio *"tema: squadra neopromossa con pochi soldi"* o *"tema: big europea con spogliatoio difficile"*.
- Se l'IA risponde con un blocco ```` ```csv ````, copia solo le righe al suo interno.
- Se qualche riga è sbagliata, l'anteprima dell'import ti dice quale e perché; le righe corrette vengono importate comunque.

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
npm run release         # build + pubblicazione su GitHub Releases (serve GH_TOKEN)
```

### Aggiornamenti automatici

L'app installata controlla gli aggiornamenti su **GitHub Releases** (`Lucagiorgi95/FC-Chaos`) con `electron-updater`: 10 secondi dopo l'avvio e poi ogni 6 ore. La nuova versione si scarica in background e compare una notifica **Riavvia ora**. Se la ignori, l'aggiornamento si installa alla chiusura. Il controllo manuale è in **Backup dati → Verifica aggiornamenti**, dove trovi anche la versione installata. In sviluppo (`electron:dev`, `electron:start`) gli aggiornamenti sono disattivati.

Il renderer non ha accesso a Node: `electron/preload.js` espone solo `window.fcChaos` (versione, stato, verifica, installa). Il processo principale accetta queste chiamate IPC solo dalle pagine `app://fc-chaos`.

**Pubblicare una versione**

1. Aggiorna `version` in `package.json` (es. `0.2.0`) e fai il commit.
2. `git tag v0.2.0 && git push origin main --tags`.
3. Il workflow `.github/workflows/release.yml` esegue i test, poi compila Windows, macOS e Linux e carica installer e `latest*.yml` in una release in bozza.
4. Quando le tre build sono riuscite, il workflow **pubblica la release da solo**: da quel momento le app installate ricevono l'aggiornamento. Se una build fallisce la release resta in bozza e nessuno riceve nulla.

Il workflow si ferma se il tag non coincide con la versione in `package.json`. Su Windows i download sono differenziali grazie ai file `.blockmap`.

### Firma del codice

> **Stato attuale: nessun certificato configurato.** Le build funzionano ma non sono firmate. Windows SmartScreen mostra "Editore sconosciuto" e macOS blocca l'apertura finché non si sceglie *Apri* dal menu contestuale.

La configurazione di electron-builder è in `packaging/electron-builder.config.cjs`. La firma si attiva da sola quando trova le credenziali nelle variabili d'ambiente, in locale o come segreti di GitHub. Per vedere cosa verrà applicato:

```bash
npm run signing:check
```

**Windows: scegli una delle due strade**

| Opzione | Costo indicativo | Segreti / variabili GitHub |
| --- | --- | --- |
| **Azure Trusted Signing** (consigliata: niente chiavette, reputazione SmartScreen immediata) | ~10 $/mese | Segreti `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`. Variabili `AZURE_TRUSTED_SIGNING_ENDPOINT` (es. `https://weu.codesigning.azure.net`), `AZURE_TRUSTED_SIGNING_ACCOUNT`, `AZURE_TRUSTED_SIGNING_PROFILE`, `AZURE_TRUSTED_SIGNING_PUBLISHER` (il nome sul certificato) |
| **Certificato OV/EV** in formato `.pfx` (Sectigo, DigiCert, SSL.com…) | 200–500 €/anno | Segreti `WIN_CSC_LINK` (file `.pfx` in base64) e `WIN_CSC_KEY_PASSWORD` |

Azure Trusted Signing richiede un'identità verificata: azienda oppure, dove disponibile, sviluppatore individuale. Dal 2023 i nuovi certificati OV/EV si emettono di solito solo su token hardware o HSM cloud. Un `.pfx` esportabile non è sempre ottenibile: verifica con il fornitore.

**macOS** (facoltativo): serve l'Apple Developer Program (99 $/anno).
- Segreti `MAC_CSC_LINK` (certificato *Developer ID Application* `.p12` in base64) e `MAC_CSC_KEY_PASSWORD`.
- Per la notarizzazione: `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.
- L'Hardened Runtime è sempre attivo (`packaging/entitlements.mac.plist`).

**Linux**: AppImage non richiede firma.

Per convertire un certificato in base64 da mettere nei segreti:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("certificato.pfx")) | Set-Clipboard
```

Quando i segreti sono pronti, imposta la variabile di repository `FC_CHAOS_FORCE_SIGNING=1`: da lì una release senza firma fallisce invece di partire non firmata. I file `*.pfx`, `*.p12` e `*.p8` sono in `.gitignore`.

Nota sugli aggiornamenti: quando l'app è firmata, electron-updater su Windows verifica che ogni aggiornamento abbia lo **stesso editore**. Una volta iniziato a firmare, mantieni lo stesso nome editore.


## Script

```bash
npm install
npm run dev        # dev server Next.js (usato da electron:dev)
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
  lib/packs.ts              pacchetti di imprevisti a tema
  lib/presidenti.ts         catalogo presidenti: caricamento e validazione della configurazione
  lib/societa.ts            sorteggio, condizioni di cambio, fine stagione, regole effettive (puro, RNG iniettabile)
  config/presidenti.json    le 12 carte presidente (segnaposto)
  lib/desktop.ts            ponte verso Electron (aggiornamenti)
  store/useChaosStore.ts    store Zustand persistito (skipHydration + rehydrate dopo il mount)
  components/               shell, viste (dashboard, generator, roster, events, history, societa), UI
  app/(app)/                route: / (dashboard) · /generatore · /rosa · /regole · /societa · /imprevisti · /storico
electron/
  main.js                   processo principale (finestra, protocollo app://, sicurezza)
  resolve-asset.js          mappatura URL → file dell'export statico
  preload.js                API minima esposta al renderer (window.fcChaos)
  updater.js                aggiornamenti automatici (electron-updater)
packaging/
  electron-builder.config.cjs  configurazione di build
  signing.cjs               firma del codice in base alle variabili d'ambiente
  entitlements.mac.plist    Hardened Runtime macOS
```

Tutti i dati restano in locale nel profilo dell'app (LocalStorage di Electron). Non c'è alcun backend.
