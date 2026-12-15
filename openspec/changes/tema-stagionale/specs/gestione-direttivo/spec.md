## ADDED Requirements

### Requirement: Calendario delle decorazioni
Nella scheda Pagine del sito il direttivo SHALL vedere le ricorrenze delle decorazioni in ordine di priorità, con quella di oggi segnata, e SHALL poter accendere o spegnere ognuna, cambiarne inizio e fine (giorno e mese; se la fine è prima dell'inizio il periodo continua nell'anno dopo), dare nome e date alla ricorrenza a scelta e spostare il compleanno, e aprirne l'anteprima. Pasqua e Carnevale SHALL avere date calcolate, non modificabili.

#### Scenario: Cambiare le date di Natale
- **WHEN** il direttivo porta l'inizio di Natale al 1 dicembre e salva
- **THEN** dal 1 dicembre `/api/impostazioni` riporta `stagione: "natale"`

### Requirement: Salvataggio del calendario controllato
`PUT /api/admin/impostazioni/stagioni` SHALL essere riservato al direttivo e SHALL accettare solo ricorrenze conosciute, date esistenti e nomi fino a 60 caratteri.

#### Scenario: Data non valida
- **WHEN** arriva una data come "02-30" o una ricorrenza sconosciuta
- **THEN** la richiesta è rifiutata con 400 e nulla viene salvato

#### Scenario: Socio senza permessi
- **WHEN** un socio che non è del direttivo prova a salvare il calendario
- **THEN** riceve 403
