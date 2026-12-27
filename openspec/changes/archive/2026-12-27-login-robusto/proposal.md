# Proposal

## Why

Il login regge già i tentativi ripetuti su un account. Restano da rendere più precisi i limiti, il cookie di accesso e il
collegamento con Google, e il registro del direttivo non dice ancora chi cambia le email di accesso e il conto PayPal.

## What Changes

- Limite anche per rete, con qualunque email; chi è già fermo non consuma il limite degli altri.
- Il cookie di accesso ha il prefisso `__Host-`, che lo lega al sito. Deve rientrare solo chi non apre il
  sito dal 22 dicembre 2026.
- I valori firmati valgono solo nell'ambiente in cui nascono (sito o anteprima).
- Google si collega da solo al primo accesso soltanto per Gmail e Google Workspace. Per le altre caselle si entra una
  volta con la password e si collega dal Profilo. Chi è già collegato non nota niente.
- Nel registro: email aggiunta, tolta o cambiata (senza l'indirizzo) e conto PayPal. Unendo due righe, quello che una
  persona ha fatto nel direttivo resta a suo nome.

Dati personali: nessun dato nuovo oltre alle voci del registro, che si cancellano dopo 24 mesi come le altre. Piano
gratuito: una scrittura in più per tentativo di accesso.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `autenticazione`: limiti, cookie, firme per ambiente, collegamento automatico di Google.
- `registro-direttivo`: voci nuove e unione di due righe.

## Impact

`src/worker/lib/sessione.ts`, `lib/firma.ts`, `lib/google.ts`, rotte di accesso, Google e direttivo, `rinnovi.ts`,
`persone.ts`. `wrangler.jsonc`: variabile `AMBIENTE` (non è un segreto). Nessuna migrazione, nessuna dipendenza.
