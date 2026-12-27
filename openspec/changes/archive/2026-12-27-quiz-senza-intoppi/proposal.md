# Quiz senza intoppi

## Why

Due intoppi possono fermare una serata. "Carica dal foglio" non aggiorna il modulo che chi conduce ha davanti, quindi il salvataggio successivo rimette le domande vecchie, e una stanza già aperta continua con quelle. Nella partita libera, chi lascia scadere il tempo resta sulla domanda senza poter andare avanti.

## What Changes

- Dopo "Carica dal foglio" il modulo mostra subito le domande del foglio e la stanza aperta le riceve. A partita iniziata compare lo stesso avviso del salvataggio.
- Nella partita libera, a tempo scaduto, il telefono chiede da solo la schermata aggiornata, con la risposta giusta e "Prossima tappa".

## Capabilities

### New Capabilities

- `quiz-serata`: domande dal foglio nella partita aperta, tempo scaduto nella partita libera.

### Modified Capabilities

Nessuna.

## Impact

`src/worker/quiz/rotte.ts`, `src/quiz/admin/Admin.tsx`, `src/quiz/Giocatore.tsx`. Nessuna modifica a database, permessi o classi Durable Object.
