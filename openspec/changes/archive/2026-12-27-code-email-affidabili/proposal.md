## Why

Le email in coda (inviti, conferme, avvisi, avvisi di apertura) vanno in errore dopo 3 tentativi anche quando a non
funzionare è Gmail. Il tentativo parte anche dopo ogni richiesta che accoda un'email, quindi in un'ora di picco i 3
tentativi finiscono in pochi minuti e quelle email non partono più. La stessa logica è copiata in quattro file.

## What Changes

- Un tentativo fallito per colpa di Gmail o della configurazione non porta più all'errore: l'email resta in coda.
- Le code leggono prima le email con meno tentativi, così una che fallisce sempre non ferma le altre.
- L'invio delle quattro code usa una sola funzione comune.

Fuori dal cambiamento: limiti giornalieri, testi delle email, ordine tra le code, avviso di Gmail fermo nel pannello.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: inviti in coda con Gmail fermo o delega mancante.
- `iscrizioni-uscite`: conferme, avvisi e comunicazioni in coda con Gmail fermo.

## Impact

- `src/worker/lib/coda-email.ts` (nuovo), `inviti.ts`, `avvisi.ts`, `conferme.ts`, `avvisami.ts`, `presenze.ts`.
- Dati personali: il destinatario di una conferma non partita resta in coda finché parte, al massimo 30 giorni come oggi.
- Nessuna migrazione, nessun cambio di permessi o di interfaccia. Resta nel piano gratuito.
