## ADDED Requirements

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
