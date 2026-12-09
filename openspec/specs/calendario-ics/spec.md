# calendario-ics Specification

## Purpose
Feed iCalendar delle uscite da sottoscrivere in Google Calendar, Apple Calendario o Outlook, che si aggiorna da solo.

## Requirements

### Requirement: Feed pubblico
`GET /calendario.ics` SHALL restituire un `VCALENDAR` con fuso `Europe/Rome` contenente le uscite dagli ultimi 60 giorni in poi, una `VEVENT` per uscita con UID stabile `evento-<id>@trequinti`, titolo, luogo di ritrovo e descrizione (difficoltà, km, dislivello, testo, indirizzo del sito).

#### Scenario: Uscita con orario
- **WHEN** un'uscita ha ora di ritrovo 08:30
- **THEN** l'evento inizia alle 08:30 e termina 8 ore dopo, non oltre le 23

#### Scenario: Uscita senza orario
- **WHEN** un'uscita non ha ora
- **THEN** l'evento è di un giorno intero
