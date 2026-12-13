# iscrizioni-uscite Specification

## Purpose
Iscrizione dei soci alle uscite (con gestione delle auto per i passaggi) e iscrizione degli ospiti alle uscite aperte ai non soci.

## Requirements

### Requirement: Iscrizione del socio
Un socio autenticato SHALL potersi iscrivere a un'uscita futura con iscrizioni aperte (`POST /api/eventi/:id/iscrivi`) indicando se viene in auto, quanti posti offre (0-8) e note. Una nuova iscrizione SHALL essere rifiutata se i posti sono esauriti; una seconda chiamata SHALL aggiornare l'iscrizione esistente.

#### Scenario: Posti esauriti
- **WHEN** l'uscita ha `posti` valorizzato e gli iscritti hanno raggiunto il limite
- **THEN** la nuova iscrizione riceve "Posti esauriti."

#### Scenario: Scadenza superata
- **WHEN** la data di oggi (fuso Europe/Rome) è successiva a `scadenza`
- **THEN** l'iscrizione riceve "Le iscrizioni sono chiuse."

### Requirement: Annullamento
Un socio SHALL poter annullare la propria iscrizione con `DELETE /api/eventi/:id/iscrivi`.

#### Scenario: Annullo
- **WHEN** il socio annulla
- **THEN** la sua riga in `iscrizioni` viene eliminata

### Requirement: Iscrizione ospite
Per le uscite con `aperto_non_soci = 1` chiunque SHALL potersi iscrivere con nome, email, telefono, note e consenso privacy (`POST /api/eventi/:id/ospite`). La stessa email SHALL NOT potersi iscrivere due volte alla stessa uscita. Valgono scadenza, posti e campo trappola anti-spam. Il consenso SHALL rimandare con un link a `/privacy` e i dati dell'ospite SHALL essere cancellati 12 mesi dopo l'uscita.

#### Scenario: Uscita riservata
- **WHEN** un ospite prova a iscriversi a un'uscita solo soci
- **THEN** la risposta è 403 "Questa uscita è riservata ai soci."

#### Scenario: Scadenza dei dati dell'ospite
- **WHEN** sono passati più di 12 mesi dall'uscita
- **THEN** l'iscrizione dell'ospite non esiste più

### Requirement: Le mie uscite
`GET /api/mie` SHALL restituire tutte le iscrizioni del socio con dati dell'uscita, e l'interfaccia SHALL mostrare un riepilogo delle uscite fatte e di quelle in programma.

#### Scenario: Storico
- **WHEN** il socio apre "Le mie uscite"
- **THEN** vede quante uscite ha fatto e a quante è iscritto

### Requirement: Scelta del ritrovo
Nel modulo di iscrizione a un'escursione il socio e l'ospite SHALL poter scegliere tra "Al punto di ritrovo" (predefinito) e "Vado direttamente alla partenza". La scelta SHALL essere modificabile finché l'iscrizione è aperta e SHALL comparire nell'elenco iscritti del direttivo. Il socio SHALL NOT vedere conferme, note del direttivo o composizione delle auto decise dal direttivo.

#### Scenario: Direttamente alla partenza
- **WHEN** un socio si iscrive scegliendo "Vado direttamente alla partenza"
- **THEN** nell'elenco iscritti del direttivo compare nel gruppo di chi va alla partenza e non viene messo in nessuna auto dal ritrovo
