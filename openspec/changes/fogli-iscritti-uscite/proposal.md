## Why

Fino a oggi per ogni escursione il direttivo creava un modulo Google nuovo, e le risposte finivano in un foglio Google nuovo, uno per uscita, che il direttivo consultava e annotava. Con l'iscrizione dal sito i moduli Google verranno dismessi, ma il direttivo vuole continuare ad avere per ogni escursione il suo foglio Google con gli iscritti, di proprietà dell'account dell'associazione, da aprire e annotare come prima.

Il sito non può creare questi file da solo: l'account di servizio Google che usa per gli altri fogli non ha spazio su Drive e non può creare file a nome dell'account Gmail dell'associazione. Per questo i file li crea uno script Google che gira sull'account dell'associazione e chiede gli iscritti al sito.

## What Changes

- **Un foglio Google per ogni uscita**, creato in automatico in una cartella di Drive dell'account dell'associazione e di sua proprietà, con nome "Iscritti - AAAA-MM-GG Titolo".
- Lo crea e lo aggiorna uno **script Google Apps Script** installato una volta sull'account dell'associazione, che ogni 5 minuti legge gli iscritti dal sito e allinea i fogli. Il codice dello script è nella repo (`apps-script/fogli-uscite.js`) e si incolla nell'editor di Apps Script seguendo la guida `docs/fogli-uscite.md`.
- **Nuova rotta di sola lettura** `GET /api/fogli-uscite`, protetta da un **token segreto nuovo** (`FOGLI_USCITE_TOKEN`, segreto di Cloudflare e proprietà dello script): restituisce le uscite pubblicate dalla settimana scorsa in poi con i loro iscritti. Senza il segreto la rotta non esiste (404).
- Nel foglio le colonne del sito sono fisse (data di iscrizione, partecipante, socio o ospite, telefono, email, ritrovo, auto, posti, lista d'attesa, note, stato, chiave). Le righe nuove si aggiungono in coda; **le colonne aggiunte a mano dal direttivo a destra non vengono mai toccate**, e le righe si ritrovano per chiave anche se il direttivo riordina il foglio.
- **Chi si disiscrive resta nel foglio con la riga barrata** e lo stato "Disiscritto"; lo stesso per chi il direttivo segna come disdetto. Le modifiche (auto, posti, note, ritrovo, uscita dalla lista d'attesa) aggiornano le celle del sito sulla stessa riga.
- **Il contatto di emergenza non finisce mai nei fogli**, così come le note del direttivo, i passaggi in auto e i numeri di tessera.
- L'informativa privacy dice che le iscrizioni alle uscite vengono copiate nei fogli Google del direttivo.

## Capabilities

### New Capabilities

- `fogli-iscritti-uscite`: un foglio Google per uscita con gli iscritti, creato e allineato da uno script sull'account dell'associazione tramite una rotta protetta da token.

### Modified Capabilities

- `privacy`: l'informativa indica la copia delle iscrizioni alle uscite nei fogli Google del direttivo.

## Impact

- **Zona sensibile, prevista in modo esplicito da questa change**: nuova rotta che espone dati dei soci (nome, telefono, email degli iscritti) protetta da un token segreto nuovo, confrontato a tempo costante. Nessun cambio a login, sessioni, ruoli o permessi esistenti.
- Worker: `src/worker/fogli-uscite.ts` (query e risposta) e la rotta in `src/worker/app.ts` o in un file di `src/worker/rotte/`; test in `tests/api/`.
- Nuovo segreto Cloudflare `FOGLI_USCITE_TOKEN` (`src/worker/segreti.d.ts`, `docs/contributi-e-segreti.md`). Nessun segreto nello script in repo: il token si inserisce nelle proprietà dello script.
- Nuova cartella `apps-script/` con lo script (JavaScript semplice, nessuna dipendenza) e test della sua logica in `tests/unit/`.
- Frontend: solo il testo dell'informativa in `src/app/dati.ts`.
- Nessun cambio a database, workflow, `wrangler.jsonc`, `vite.config.ts` o dipendenze.
- Costi: gratis. Cloudflare riceve circa 290 richieste al giorno in più; lo script resta nei limiti gratuiti di Apps Script per gli account Gmail (90 minuti di trigger al giorno, ne usa pochi).
