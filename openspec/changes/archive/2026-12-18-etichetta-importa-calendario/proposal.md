## Why

Nella pagina Eventi il pulsante "Aggiungi al calendario" sembra aggiungere le uscite a un calendario dentro il sito,
mentre scarica il file `/calendario.ics` con tutte le uscite, da importare in un'app esterna (Google Calendar, Apple
Calendario, Outlook). Chi lo usa non capisce cosa succede né dove finiscono gli eventi.

## What Changes

- Il pulsante della pagina Eventi diventa "Importa in Google, Apple, Outlook", con un suggerimento (`title`) che dice
  che scarica un file con tutte le uscite da importare nel proprio calendario.
- Il comportamento resta lo stesso: link a `/calendario.ics`. Il pulsante "Aggiungi al calendario" della pagina del
  singolo evento non cambia, perché il suo menu spiega già le due scelte.

## Capabilities

### New Capabilities

### Modified Capabilities

- `calendario-ics`: requisito nuovo sul pulsante della pagina Eventi che porta al feed.

## Impact

- Frontend: solo il testo del pulsante in `src/app/pagine/Uscite.tsx`; README.
- Nessuna modifica a database, API, login, permessi o peso del sito.
