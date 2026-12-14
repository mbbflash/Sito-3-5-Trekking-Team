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

### Requirement: Pulsante Iscriviti delle pagine pubbliche
I pulsanti di iscrizione della pagina di un'uscita e dell'elenco delle uscite SHALL portare alla scheda Uscite dell'area soci con il modulo di quell'uscita già aperto (`/area/uscite?iscrivi=ID`), qualunque sia il ruolo (socio, direttivo, volontario). Se l'iscrizione è chiusa o l'uscita è piena senza lista d'attesa, la scheda SHALL mostrare l'uscita senza aprire il modulo.

#### Scenario: Direttivo dalla pagina dell'uscita
- **WHEN** un membro del direttivo già entrato preme "Iscriviti" nella pagina di un'uscita
- **THEN** arriva nella scheda Uscite dell'area soci con il modulo di quell'uscita aperto

### Requirement: Iscrizione dopo l'accesso
Chi non ha fatto l'accesso SHALL vedere prima la schermata di accesso e, dopo l'accesso con password o con Google, SHALL ritrovare aperto il modulo dell'uscita scelta.

#### Scenario: Accesso con Google in mezzo
- **WHEN** un socio non entrato preme "Entra e iscriviti" e accede con Google
- **THEN** dopo il ritorno sul sito trova aperto il modulo di quell'uscita

### Requirement: Nessun modulo ospite per chi è entrato
Chi ha fatto l'accesso SHALL NOT ricevere il modulo per gli ospiti, anche per le uscite aperte ai non soci: si iscrive con il modulo dei soci.

#### Scenario: Socio entrato su un'uscita aperta a tutti
- **WHEN** un socio entrato preme "Iscriviti" su un'uscita aperta ai non soci nell'elenco pubblico
- **THEN** si apre il modulo dei soci (auto e ritrovo) e non quello per gli ospiti

### Requirement: Iscrizione ospite solo per uscite future
L'iscrizione di un ospite SHALL essere rifiutata con "Uscita già passata." se la data dell'uscita è precedente a oggi (fuso Europe/Rome).

#### Scenario: Uscita di ieri
- **WHEN** un ospite prova a iscriversi a un'uscita aperta di ieri
- **THEN** la risposta è "Uscita già passata." e nessuna iscrizione viene salvata
