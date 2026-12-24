## MODIFIED Requirements

### Requirement: Feed pubblico
`GET /calendario.ics` SHALL restituire un `VCALENDAR` con fuso `Europe/Rome` contenente le uscite dagli ultimi 60 giorni in poi, una `VEVENT` per uscita con UID stabile `evento-<id>@trequinti`, titolo, luogo di ritrovo e descrizione (difficoltà, km, dislivello, testo, link alla pagina dell'evento `/eventi/<id>`). Un'uscita annullata SHALL avere `STATUS:CANCELLED`. La risposta SHALL restare in cache al massimo 5 minuti, la stessa per qualunque parametro dell'indirizzo.

#### Scenario: Uscita con orario
- **WHEN** un'uscita ha ora di ritrovo 08:30
- **THEN** l'evento inizia alle 08:30 e termina 8 ore dopo, non oltre le 23

#### Scenario: Uscita senza orario
- **WHEN** un'uscita non ha ora
- **THEN** l'evento è di un giorno intero

#### Scenario: Uscita annullata
- **WHEN** il direttivo annulla un'uscita
- **THEN** entro 5 minuti il feed la mostra come annullata
