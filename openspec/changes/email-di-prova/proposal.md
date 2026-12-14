# Proposal

## Why

Il 14 dicembre 2026 Matteo ha configurato l'invio delle email con Gmail (change `email-con-gmail`): account di
servizio, delega a livello di dominio e secret su Cloudflare. Oggi però l'unico modo per capire se funziona è mandare
una vera email di primo accesso a un socio, e se qualcosa non va il pannello mostra solo un "non partita" generico.
Serve un modo per mandare una email di prova dal sito, a un indirizzo scelto da chi la manda, e vedere subito
l'errore preciso di Google (delega mancante, scope sbagliato, utente inesistente, API spenta).

## What Changes

- Nel riquadro **Email di primo accesso** (Area soci > Direttivo > Soci) un piccolo modulo **Email di prova**: campo
  indirizzo precompilato con l'email di chi è entrato, modificabile, e pulsante **Invia email di prova**.
- Nuova rotta `POST /api/admin/email-prova` (solo direttivo, come le altre `/api/admin/`): manda subito una email
  breve con oggetto "Email di prova dal sito Tre Quinti Trekking", con lo stesso mittente e lo stesso "rispondi a"
  delle email vere, e risponde con l'esito.
- Se l'invio fallisce, il pannello mostra **il passo che ha fallito** (token di Google o invio Gmail), il codice HTTP
  e il messaggio di errore restituito da Google (per esempio `unauthorized_client`), con un suggerimento in italiano
  sulla causa più probabile. Il messaggio di Google non contiene segreti.
- Limite di **10 email di prova ogni 15 minuti** per ogni membro del direttivo, per evitare usi impropri.
- L'invio di prova non passa dalla coda degli inviti e non conta nel limite giornaliero delle email di primo accesso.
- Anteprima con dati finti: la rotta risponde con un invio riuscito simulato.

## Impact

- Nessuna zona sensibile: niente schema del database (il limite usa la tabella `tentativi_login` già esistente),
  niente login, permessi, segreti nuovi, workflow o configurazione Cloudflare.
- Codice: `src/worker/lib/email.ts` (dettaglio dell'errore), `src/worker/foglio.ts` (`ErroreTokenGoogle` conserva il
  codice di errore di Google), `src/worker/rotte/inviti.ts`, `src/app/pagine/area/Direttivo.tsx`,
  `src/app/anteprima/server.ts`, `src/shared/tipi.ts`, test API ed e2e, `docs/email.md`, `docs/api.md`.
