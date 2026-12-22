## MODIFIED Requirements

### Requirement: Cancellazione dei dati al logout
Al logout, dall'area soci o dalla gestione del quiz, il sito SHALL cancellare dal dispositivo tutti i dati legati alla persona,
compresi la coda delle azioni non inviate, i nomi delle presenze del giorno e i testi in preparazione. Un altro utente che apre
il sito sullo stesso dispositivo SHALL NOT poter vedere i dati del socio precedente. Se ci sono azioni non inviate o testi in
preparazione, prima del logout il sito SHALL chiedere conferma dicendo quanti sono.

#### Scenario: Telefono condiviso
- **WHEN** un socio esce dall'area soci e un'altra persona apre il sito sullo stesso telefono senza rete
- **THEN** l'area soci mostra solo il messaggio che serve la connessione per accedere

#### Scenario: Sessione scaduta
- **WHEN** il socio riapre l'app con la rete e la sessione risulta scaduta
- **THEN** i dati offline vengono cancellati e compare il modulo di login

#### Scenario: Uscita con modifiche in attesa
- **WHEN** un socio con una nota del diario non ancora inviata preme Esci
- **THEN** il sito avvisa che una modifica non è stata inviata e si perderà, ed esce solo se il socio conferma

#### Scenario: Uscita dalla gestione del quiz
- **WHEN** una persona del direttivo preme "Esci" nella gestione del quiz aperta sul sito
- **THEN** dal dispositivo spariscono gli stessi dati che toglie "Esci" dell'area soci

## ADDED Requirements

### Requirement: Sessione finita confermata dal sito
Quando una chiamata risponde 401 il sito SHALL chiedere a `/api/me` se la sessione c'è ancora, e SHALL cancellare i dati della
persona solo se la risposta dice di no. I testi in preparazione SHALL restare, per la stessa persona che rientra.

#### Scenario: 401 con la sessione valida
- **WHEN** una chiamata risponde 401 ma `/api/me` dice che la persona è ancora collegata
- **THEN** le copie e le azioni non inviate restano sul dispositivo

### Requirement: Preferenze che restano sul dispositivo
Dopo il logout SHALL restare sul dispositivo solo ciò che non dice chi era entrato, come tema, aspetto e suoni.

#### Scenario: Tema scuro dopo l'uscita
- **WHEN** un socio con il tema scuro preme "Esci"
- **THEN** il sito resta scuro e non c'è più nessun dato della persona

### Requirement: Durata della copia per l'uso senza rete
La copia dell'area soci SHALL valere quanto una sessione: 30 giorni dall'ultima apertura con la rete, 7 per il direttivo. Una
copia più vecchia SHALL NOT essere mostrata e SHALL essere cancellata alla lettura.

#### Scenario: Telefono fermo da tempo
- **WHEN** un membro del direttivo apre l'area soci senza rete 8 giorni dopo l'ultima apertura con la rete
- **THEN** vede il messaggio che serve la connessione e la copia non c'è più

### Requirement: Uscita e cambio di persona nelle altre schede
Quando una persona esce, o ne entra una diversa, le altre schede dello stesso browser con la persona di prima SHALL ricaricarsi
senza i suoi dati, e SHALL NOT salvare di nuovo sue copie o suoi testi sul dispositivo.

#### Scenario: Due schede aperte
- **WHEN** un socio con due schede aperte sull'area soci preme "Esci" in una
- **THEN** anche l'altra mostra il modulo di accesso e sul dispositivo non resta nessuna copia

### Requirement: Testi in preparazione legati a chi li scrive
Il sito SHALL tenere sul dispositivo i testi non ancora salvati (riserva dell'editor delle pagine, "Nuova uscita") con chi li ha
scritti e quando, SHALL proporli solo alla stessa persona entro 30 giorni e SHALL cancellare gli altri al primo accesso.

#### Scenario: Entra un'altra persona
- **WHEN** la sessione di un membro del direttivo scade con un'uscita in preparazione e sullo stesso computer entra un altro
- **THEN** il secondo apre "Nuova uscita" vuota e il testo del primo non è più sul dispositivo

#### Scenario: Rientra la stessa persona
- **WHEN** la sessione scade e rientra la stessa persona
- **THEN** il sito le propone di riprendere il lavoro
