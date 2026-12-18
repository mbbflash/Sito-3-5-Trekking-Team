## Why

La pagina Eventi mostra i prossimi eventi e un archivio di centinaia di uscite passate, senza modo di restringere
l'elenco. Chi cerca "un'escursione facile" o "un posto dove non sono mai stato" deve scorrere tutto. È la proposta 11
della pagina "Migliorie per l'area soci", approvata da Matteo il 15 dicembre 2026.

## What Changes

- Barra dei filtri sopra l'elenco "Prossimi eventi" e sopra l'archivio: cerca nel titolo, tipo (escursioni o
  eventi), difficoltà, dislivello a fasce; solo nei prossimi eventi "con posti liberi"; per chi è entrato "solo mete
  nuove per me" (titoli diversi da quelli delle uscite passate a cui era iscritto).
- I filtri stanno nell'indirizzo (`?tipo=escursione&diff=Facile`), così un link filtrato si può condividere; un
  contatore dice quanti eventi restano e un pulsante li toglie tutti.
- Da telefono la barra è chiusa in un riquadro "Filtri" che dice quanti filtri sono attivi.
- Il calcolo dei filtri è una funzione pura in `src/shared/filtri-eventi.ts`, solo nel browser: nessuna API nuova,
  nessuna query in più.
- Interruttore `filtri_eventi` nel registro "Funzioni del sito" (acceso di default); spento, la pagina torna com'era.

## Capabilities

### New Capabilities

### Modified Capabilities

- `sito-pubblico`: filtri nella pagina Eventi (l'interruttore è una voce in più del registro esistente).

## Impact

- Frontend: `src/app/pagine/Uscite.tsx`, nuovo `src/app/componenti/FiltriEventi.tsx`, `src/shared/filtri-eventi.ts`,
  `src/shared/funzioni.ts`, `stili.css`.
- Nessuna modifica a database, API, login o permessi. La vista "Mese" resta senza filtri.
- La pagina Eventi è nel primo caricamento: i filtri aggiungono circa 1,8 KB gzip (da 164,4 a 166,2 KB, limite 200).
