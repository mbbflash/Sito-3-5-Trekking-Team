## ADDED Requirements

### Requirement: Home con un'uscita annullata o rimandata
Il cartello della home SHALL mostrare il primo evento in programma, saltando quelli annullati o rimandati. Per ogni
evento saltato SHALL comparire sopra il cartello una striscia con titolo, data, stato e link ai dettagli; a chi era
iscritto SHALL dire cosa succede alla sua iscrizione. La fila degli eventi successivi SHALL NOT ripetere gli eventi
già in cima e SHALL contare come "in programma" solo gli eventi né annullati né rimandati.

#### Scenario: Prossima uscita annullata
- **WHEN** l'uscita di sabato è annullata e quella del sabato dopo è in programma
- **THEN** il cartello mostra l'uscita del sabato dopo e sopra c'è la striscia "<uscita> di sab 19 dic è annullata"

#### Scenario: Socio iscritto all'uscita annullata
- **WHEN** un socio iscritto all'uscita annullata apre la home
- **THEN** la striscia aggiunge "La tua iscrizione è annullata, non devi fare nulla"

### Requirement: Cartello senza eventi in programma
Se tutti gli eventi futuri sono annullati o rimandati, il cartello SHALL mostrare il primo con lo stato in evidenza,
senza posti liberi, apertura delle iscrizioni o pulsante d'iscrizione, e SHALL offrire "Guarda gli altri eventi".

#### Scenario: Unica uscita rimandata
- **WHEN** l'unico evento futuro è rimandato
- **THEN** il cartello dice "Rimandata", non mostra i posti e il pulsante è "Guarda gli altri eventi"

### Requirement: Uscite annullate o rimandate riconoscibili
Nelle card degli eventi un'uscita annullata o rimandata SHALL avere la data in grigio e lo stato sotto il titolo,
con icona e testo, e SHALL NOT mostrare posti liberi né "iscrizioni entro"; una rimandata SHALL mostrare la data
barrata e "nuova data da definire". Nella vista Mese il titolo SHALL essere barrato, con lo stato in testo per gli
screen reader. Il filtro "con posti liberi" SHALL NOT mostrare uscite ferme.

#### Scenario: Card di un'uscita annullata
- **WHEN** un visitatore apre la pagina Eventi e un'uscita con 9 posti liberi è annullata
- **THEN** la sua card dice "Annullata" sotto il titolo e non mostra né "9 posti liberi" né "iscrizioni entro"

#### Scenario: Iscritto a un'uscita rimandata
- **WHEN** un socio iscritto guarda nella pagina Eventi un'uscita rimandata
- **THEN** la card dice che la sua iscrizione resta valida per la nuova data

### Requirement: Pagina di un'uscita annullata o rimandata
La pagina di un evento annullato o rimandato SHALL mostrare lo stato nella testata al posto del ritrovo e un avviso
che dice cosa succede alle iscrizioni, con il link agli altri eventi.

#### Scenario: Pagina di un'uscita annullata
- **WHEN** un visitatore apre la pagina di un'uscita annullata
- **THEN** la testata dice "Annullata" e l'avviso "Questa uscita è annullata" porta agli altri eventi

## MODIFIED Requirements

### Requirement: Calendario e ritrovo nella pagina dell'evento
Con la stessa funzione accesa, per un evento futuro né annullato né rimandato la pagina SHALL offrire "Aggiungi al calendario", con la scelta tra Google Calendar (link precompilato, fuso `Europe/Rome`) e il file `.ics` del solo evento, e, se il ritrovo è scritto, "Ritrovo su Maps", che apre Google Maps sulla ricerca del ritrovo. I link esterni SHALL aprirsi in una scheda nuova.

#### Scenario: Evento futuro con ritrovo
- **WHEN** un visitatore apre la pagina di un evento futuro con ritrovo "Piazzale Don Baroni"
- **THEN** vede "Aggiungi al calendario", "Ritrovo su Maps" con link a `https://www.google.com/maps/search/?api=1&query=Piazzale%20Don%20Baroni` e "Condividi"

#### Scenario: Scelta del calendario
- **WHEN** il visitatore preme "Aggiungi al calendario"
- **THEN** sceglie tra "Google Calendar" e "Apple, Outlook e altri (.ics)", che scarica `/eventi/<id>.ics`

#### Scenario: Evento passato o annullato
- **WHEN** l'evento è passato o annullato
- **THEN** la pagina mostra solo "Condividi"

#### Scenario: Evento rimandato
- **WHEN** l'evento è rimandato e la nuova data non c'è ancora
- **THEN** la pagina mostra solo "Condividi", senza la vecchia data da salvare nel calendario

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione `evento_strumenti`
- **THEN** la pagina dell'evento non mostra nessuno dei tre pulsanti
