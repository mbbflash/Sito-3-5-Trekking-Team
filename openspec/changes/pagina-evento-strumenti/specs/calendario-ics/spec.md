## MODIFIED Requirements

### Requirement: Feed pubblico
`GET /calendario.ics` SHALL restituire un `VCALENDAR` con fuso `Europe/Rome` contenente le uscite dagli ultimi 60 giorni in poi, una `VEVENT` per uscita con UID stabile `evento-<id>@trequinti`, titolo, luogo di ritrovo e descrizione (difficoltà, km, dislivello, testo, link alla pagina dell'evento `/eventi/<id>`). Un'uscita annullata SHALL avere `STATUS:CANCELLED`.

#### Scenario: Uscita con orario
- **WHEN** un'uscita ha ora di ritrovo 08:30
- **THEN** l'evento inizia alle 08:30 e termina 8 ore dopo, non oltre le 23

#### Scenario: Uscita senza orario
- **WHEN** un'uscita non ha ora
- **THEN** l'evento è di un giorno intero

#### Scenario: Uscita annullata
- **WHEN** il direttivo annulla un'uscita
- **THEN** alla successiva lettura del feed il calendario la mostra come annullata

## ADDED Requirements

### Requirement: File di un singolo evento
`GET /eventi/<id>.ics` SHALL restituire un `VCALENDAR` con la sola `VEVENT` di quell'evento, nello stesso formato del feed, con `content-disposition: attachment` e nome file `evento-<id>.ics`. Un evento inesistente o in bozza SHALL dare 404.

#### Scenario: Evento pubblicato
- **WHEN** un visitatore scarica `/eventi/7.ics`
- **THEN** riceve un file `text/calendar` con `UID:evento-7@trequinti` e nessun altro evento

#### Scenario: Evento in bozza
- **WHEN** qualcuno chiede il file di un evento in bozza
- **THEN** riceve 404
