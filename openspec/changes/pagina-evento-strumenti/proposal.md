## Why

Chi apre la pagina di un evento oggi legge data, ora e ritrovo ma poi deve copiarli a mano: nel calendario del
telefono, nelle mappe per arrivare al ritrovo, nel messaggio per invitare un amico. Il feed `/calendario.ics`
aggiunge tutti gli eventi, non quello che interessa. Tre scorciatoie sulla pagina dell'evento tolgono questi passaggi.

## What Changes

- Sulla pagina di un evento (`/eventi/<id>`) compare una riga di pulsanti:
  - **Aggiungi al calendario**, con due scelte: Google Calendar (link precompilato) oppure "Apple, Outlook e altri",
    che scarica il file `.ics` del solo evento;
  - **Ritrovo su Maps**, che apre Google Maps sul luogo di ritrovo (app sul telefono, sito sul computer);
  - **Condividi**, che apre la condivisione del telefono (WhatsApp, Telegram...) o, dove non c'è, copia il link.
- Calendario e mappa compaiono solo per gli eventi futuri non annullati; il ritrovo solo se è scritto.
- Nuovo indirizzo `GET /eventi/<id>.ics`: file iCalendar con il solo evento, stesso formato del feed.
- Il feed e il file del singolo evento mettono nella descrizione il link alla pagina dell'evento (prima l'indirizzo
  del sito) e segnano come annullati (`STATUS:CANCELLED`) gli eventi annullati.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: pulsanti calendario, ritrovo e condivisione nella pagina dell'evento.
- `calendario-ics`: file `.ics` di un singolo evento, link alla pagina dell'evento, eventi annullati.

## Impact

- `src/worker/lib/ics.ts`, `src/worker/rotte/pubbliche.ts`, `src/app/pagine/Uscita.tsx`, nuovo
  `src/app/componenti/StrumentiEvento.tsx`, `src/app/componenti/icone-svg.ts`, `src/app/stili.css`.
- Nessuna dipendenza, nessun dato nuovo, nessuna modifica al database. Link esterni solo in uscita (Google Maps e
  Google Calendar si aprono in una scheda nuova): la CSP non cambia.
- Test: `tests/api/pubbliche.test.ts`, `tests/e2e/pagine-pubbliche.spec.ts`.
