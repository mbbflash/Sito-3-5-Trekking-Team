# calendario-ics Specification

## Purpose
Feed iCalendar delle uscite da sottoscrivere in Google Calendar, Apple Calendario o Outlook, che si aggiorna da solo.

## Requirements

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

### Requirement: File di un singolo evento
`GET /eventi/<id>.ics` SHALL restituire un `VCALENDAR` con la sola `VEVENT` di quell'evento, nello stesso formato del feed, con `content-disposition: attachment` e nome file `evento-<id>.ics`. Un evento inesistente o in bozza SHALL dare 404.

#### Scenario: Evento pubblicato
- **WHEN** un visitatore scarica `/eventi/7.ics`
- **THEN** riceve un file `text/calendar` con `UID:evento-7@trequinti` e nessun altro evento

#### Scenario: Evento in bozza
- **WHEN** qualcuno chiede il file di un evento in bozza
- **THEN** riceve 404

### Requirement: Calendario personale del socio
Un socio attivo SHALL poter creare un link personale `GET /calendario/<codice>.ics` (codice casuale di 32 byte) con le uscite pubblicate a cui è iscritto dagli ultimi 60 giorni in poi, escluse le iscrizioni disdette, nello stesso formato del feed. Codice sconosciuto, socio disattivato o funzione `calendario_personale` spenta SHALL dare 404.

#### Scenario: Socio iscritto a due uscite
- **WHEN** un socio iscritto a due uscite e in lista d'attesa per una terza apre il suo link
- **THEN** il calendario ha tre eventi e il terzo ha il titolo che comincia con "In lista d'attesa: "

#### Scenario: Iscrizione disdetta
- **WHEN** il socio disdice un'iscrizione
- **THEN** quell'uscita sparisce dal suo calendario alla lettura successiva

#### Scenario: Link cambiato
- **WHEN** il socio cambia il link
- **THEN** il vecchio indirizzo risponde 404 e il nuovo funziona

### Requirement: Pulsante del feed nella pagina Eventi
La pagina Eventi SHALL offrire, accanto alle schede delle viste, il pulsante "Importa in Google, Apple, Outlook" che
porta a `/calendario.ics`, con un suggerimento che dice che scarica un file con tutte le uscite da importare nel
proprio calendario.

#### Scenario: Visitatore nella pagina Eventi
- **WHEN** un visitatore apre `/eventi`
- **THEN** vede il pulsante "Importa in Google, Apple, Outlook" con link a `/calendario.ics`

### Requirement: Stato nel titolo del calendario
In ogni file `.ics` del sito (feed pubblico, singolo evento, calendario personale) il titolo di un'uscita annullata
SHALL iniziare con "Annullata: " e quello di una rimandata con "Rimandata: ". Un'uscita rimandata SHALL avere
`STATUS:TENTATIVE`.

#### Scenario: Uscita rimandata nel feed
- **WHEN** il direttivo rimanda un'uscita "Monte Forato"
- **THEN** alla lettura successiva del feed l'evento ha `SUMMARY:Rimandata: Monte Forato` e `STATUS:TENTATIVE`
