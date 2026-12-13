# Proposal

## Why

Matteo (13 dicembre 2026) vuole togliere la parola segreta davanti a `beta.trequintitrekking.it`: la sera prima, anche
da Firefox, la pagina "Vetta in costruzione" si ricaricava dopo l'invio della parola senza dare errori, e chi riceveva
il link restava fuori. Al posto della parola basta un avviso che il sito è in costruzione, con un pulsante OK che
lascia entrare.

## What Changes

- La pagina "Vetta in costruzione" resta (stessa grafica) ma **senza campo**: frase sul sito in costruzione e
  pulsante **OK, entra**. Il pulsante manda un modulo senza script a `POST /accesso-beta`, che lascia un cookie
  semplice `tq_beta` (30 giorni, HttpOnly, Secure, SameSite=Lax) e riporta alla pagina chiesta.
- Il cookie non è più firmato: dice solo "avviso già visto", non protegge nulla. Vale qualsiasi valore, quindi chi
  aveva già sbloccato il sito con la parola non rivede l'avviso.
- **API, calendario e file non sono più bloccati**: l'avviso si mostra solo alle pagine aperte dal browser. Le
  risposte del sito tengono `x-robots-tag: noindex` finché l'avviso è acceso, così i motori di ricerca non indicizzano
  la beta.
- Spariscono parola, impronta, confronto in tempo costante e limite dei tentativi.
- Interruttore: riga `Avviso` (o la vecchia `Protezione`) della scheda **Sito** del foglio soci, ON/OFF. Senza la
  riga resta acceso se sul Worker c'è ancora `BETA_PAROLA` o `BETA_PASSWORD` (come oggi in produzione), così
  pubblicare non cambia nulla per chi oggi non vede la beta. La riga `Parola segreta` del foglio non si legge più.

## Capabilities

### Modified Capabilities

- `piattaforma-sicurezza`: la parola segreta della beta diventa un avviso "sito in costruzione" con pulsante OK.

## Impact

- `src/worker/lib/beta.ts`, `src/worker/lib/pagina-beta.ts`, `src/worker/soci-foglio.ts`, `src/worker/segreti.d.ts`.
- Test `tests/api/beta.test.ts`, `tests/api/soci-foglio.test.ts`, `tests/api/quiz.test.ts`.
- Documentazione: `README.md`, `LEGGIMI.md`, `docs/foglio-soci.md`, `docs/email.md`, `docs/contributi-e-segreti.md`.
- Nessuna modifica allo schema, a `wrangler.jsonc` o ai workflow. Nessun costo aggiuntivo.
- La chiave `beta_parola` della tabella `impostazioni` resta inutilizzata e la sincronizzazione la cancella.
