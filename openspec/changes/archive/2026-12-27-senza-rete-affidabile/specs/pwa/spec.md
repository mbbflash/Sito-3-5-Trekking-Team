## ADDED Requirements

### Requirement: Modifica fatta durante l'invio
Se la stessa cosa cambia mentre la versione precedente è in viaggio, la versione nuova MUST restare in coda e SHALL partire
appena la prima ha avuto risposta, qualunque sia l'esito.

#### Scenario: Nota corretta con poco segnale
- **WHEN** un socio salva una nota del diario e la corregge prima che la prima versione abbia avuto risposta
- **THEN** partono entrambe, in ordine, e sul sito resta quella corretta

### Requirement: Copia con la rete lenta
Se la rete non risponde entro 4 secondi e sul dispositivo c'è una copia dei dati pubblici o del socio collegato, il sito SHALL
mostrare la copia con l'avviso "Sei offline o la rete non risponde." e la data del salvataggio. La risposta arrivata in ritardo SHALL
aggiornare la copia. Senza una copia il sito SHALL aspettare la rete. Le richieste che chiedono il valore vero MUST NOT usare
la copia.

#### Scenario: Una tacca di segnale
- **WHEN** un socio apre "I miei eventi" e la richiesta resta senza risposta
- **THEN** dopo 4 secondi vede le sue uscite dell'ultima copia, con l'avviso
