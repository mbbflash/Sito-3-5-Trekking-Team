## ADDED Requirements

### Requirement: Rinnovi da controllare
La scheda Richieste del pannello SHALL mostrare la sezione "Rinnovi da controllare" con i rinnovi inviati dai soci:
nome e cognome, numero di tessera, scadenza attuale, tessera scelta, modo di pagamento, data e link "Ricevuta" che
apre il file solo per il direttivo. Ogni rinnovo da controllare SHALL avere i pulsanti "Registrato", che chiede
conferma di aver aggiornato la scadenza nel Libro Soci, e "Scarta". I rinnovi decisi negli ultimi 60 giorni SHALL
restare visibili con il loro stato.

#### Scenario: Rinnovo registrato
- **WHEN** un membro del direttivo apre la ricevuta di un rinnovo, aggiorna la scadenza nel Libro Soci e preme "Registrato"
- **THEN** dopo la conferma il rinnovo risulta registrato e il socio lo vede nel suo Profilo

#### Scenario: Ricevuta per un socio
- **WHEN** un socio prova ad aprire l'indirizzo della ricevuta di un rinnovo
- **THEN** la risposta è un errore 403

### Requirement: Registro e notifiche dei rinnovi
Ogni decisione su un rinnovo SHALL finire nel registro del direttivo e la campanella SHALL contare anche i rinnovi
arrivati dall'ultimo controllo.

#### Scenario: Notifica di un rinnovo
- **WHEN** un socio invia la ricevuta di rinnovo e un membro del direttivo ha le notifiche attive
- **THEN** la notifica successiva conta il rinnovo arrivato

### Requirement: Interruttore del rinnovo dal sito
Tra le funzioni del sito SHALL esserci l'interruttore "Rinnovo della tessera dal sito con ricevuta", acceso di default. Da spento il
Profilo e la Bacheca dei soci SHALL NOT mostrare la sezione di rinnovo e il server SHALL rifiutare nuovi rinnovi; i
rinnovi già arrivati SHALL restare nella sezione "Rinnovi da controllare".

#### Scenario: Rinnovo spento
- **WHEN** il direttivo spegne "Rinnovo della tessera dal sito con ricevuta" e un socio con tessera scaduta apre il Profilo
- **THEN** la sezione "Quota e rinnovo" non c'è e un invio diretto al server riceve un errore

### Requirement: Interruttore del pagamento con PayPal
Tra le funzioni del sito SHALL esserci l'interruttore "Pagamento con PayPal" e la scheda Richieste SHALL avere il
campo per il nome paypal.me dell'associazione, che accetta anche il link incollato. Il nome SHALL essere fatto di lettere e numeri, da 1 a 20
caratteri. Il pagamento con PayPal SHALL partire spento e SHALL comparire a soci e visitatori solo da acceso e con un
nome valido.

#### Scenario: Link incollato
- **WHEN** il direttivo incolla `https://www.paypal.com/paypalme/TreQuintiProva` e accende l'interruttore
- **THEN** il sito salva il nome `TreQuintiProva` e modulo di adesione e rinnovo mostrano "Paga con PayPal"

#### Scenario: Nome non valido
- **WHEN** il direttivo scrive un nome con spazi o simboli
- **THEN** il sito mostra un errore e non salva
