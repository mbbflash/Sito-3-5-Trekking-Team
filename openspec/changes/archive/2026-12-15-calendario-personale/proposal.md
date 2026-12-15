## Why

Il feed `/calendario.ics` mette nel calendario tutti gli eventi dell'associazione. Chi vuole vedere solo le uscite a
cui è iscritto deve aggiungerle una per una. Un calendario personale da sottoscrivere una volta sola, che si aggiorna
da solo quando ci si iscrive o si disdice, toglie il problema.

## What Changes

- Nella scheda "I miei eventi" dell'area soci, card "Il tuo calendario": il socio crea un link personale e lo
  aggiunge a Google Calendar, Apple Calendario o Outlook con un tocco, oppure lo copia. Può cambiarlo (il vecchio
  smette di funzionare) o disattivarlo.
- Nuovo indirizzo pubblico `GET /calendario/<codice>.ics`: gli eventi a cui il socio è iscritto, dagli ultimi 60
  giorni in poi, stesso formato del feed; chi è in lista d'attesa lo vede nel titolo. Le iscrizioni disdette non ci
  sono. Il codice è casuale (32 byte), è l'unica cosa che lo protegge, come i calendari privati di Google.
- API del socio: `GET`, `POST` (crea o cambia) e `DELETE` (disattiva) su `/api/calendario-personale`.
- Database: colonna `utenti.calendario_token` con indice unico (migrazione nuova).
- Interruttore `calendario_personale` nelle Funzioni del sito (change `funzioni-attivabili`), acceso di default:
  spento, la card sparisce e i link rispondono 404.

## Capabilities

### New Capabilities

### Modified Capabilities
- `calendario-ics`: calendario personale del socio.
- `area-soci`: card "Il tuo calendario" in I miei eventi.

## Impact

- `schema.sql` e `migrations/` (zona sensibile, prevista da questa change), `src/worker/calendario-personale.ts`,
  `src/worker/lib/ics.ts`, `src/worker/index.ts`, `src/shared/funzioni.ts`, `src/app/pagine/area/Schede.tsx`,
  nuovo `src/app/pagine/area/CalendarioPersonale.tsx`, server finto dell'anteprima.
- Privacy: il link mostra titolo, data e ritrovo delle proprie uscite, dati già pubblici tranne il fatto di esserci
  iscritti. Un socio disattivato (attivo = 0) non ha più il calendario.
- Test: `tests/api/calendario-personale.test.ts`.
