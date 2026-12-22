# porta-un-amico Specification

## Purpose

Il link personale con cui un socio invita un amico a un’uscita o a diventare socio; chi invita vede solo i numeri, mai i nomi, e prende il badge "Cicerone" (change area-soci-nuove-funzioni).

## Requirements

### Requirement: Link personale Porta un amico
Con la funzione "Porta un amico" accesa, "I miei eventi" SHALL mostrare al socio un link personale agli eventi del
sito con un codice di 8 caratteri che non contiene dati del socio, con i comandi per copiarlo e condividerlo. Il
codice SHALL essere creato alla prima apertura e restare lo stesso.

#### Scenario: Prima apertura
- **WHEN** un socio apre per la prima volta la card "Porta un amico"
- **THEN** vede un link del tipo `/eventi?amico=CODICE` che resta uguale alle aperture successive

### Requirement: Amico collegato a chi l'ha invitato
Quando una persona apre il sito da un link "Porta un amico", il browser SHALL ricordare il codice per 90 giorni e
mandarlo con l'iscrizione da ospite e con la domanda di adesione. Il server SHALL collegare l'iscrizione o la domanda
al socio attivo che possiede il codice; un codice sconosciuto SHALL essere ignorato senza errore.

#### Scenario: Ospite dal link
- **WHEN** una persona apre il link di un socio e si iscrive come ospite a un'uscita
- **THEN** l'iscrizione risulta portata da quel socio

#### Scenario: Codice inventato
- **WHEN** il modulo ospite arriva con un codice che non esiste
- **THEN** l'iscrizione va a buon fine senza collegamenti

### Requirement: Domanda di adesione di un amico
Una domanda di adesione senza codice ma con l'email di un ospite già collegato SHALL ereditare lo stesso socio. Una
domanda con la stessa email del socio che invita MUST NOT contare.

#### Scenario: Adesione dopo l'uscita
- **WHEN** l'ospite portato da un socio manda più tardi la domanda di adesione con la stessa email, da un altro telefono
- **THEN** la domanda risulta portata dallo stesso socio

#### Scenario: Stessa email del socio
- **WHEN** arriva una domanda con il codice di un socio e la sua stessa email
- **THEN** la domanda non risulta portata da nessuno

### Requirement: Conteggi senza nomi
La card "Porta un amico" SHALL mostrare solo quanti amici si sono iscritti a un'uscita e quanti sono diventati soci
(domanda approvata). Nomi, email, telefoni e uscite degli amici MUST NOT arrivare a chi ha invitato.

#### Scenario: Amico diventato socio
- **WHEN** il direttivo approva la domanda di un amico portato dal socio
- **THEN** la card del socio passa a "1 diventato socio" senza dire chi

### Requirement: Badge Cicerone
Con le funzioni "Porta un amico" e "Livelli, badge e sfide" accese, il socio SHALL prendere il badge "Cicerone" quando un
amico portato da lui diventa socio, con un secondo grado a tre amici, alla data di approvazione. Con "Porta un amico"
spenta il badge MUST NOT comparire.

#### Scenario: Primo amico socio
- **WHEN** la domanda di un amico portato dal socio viene approvata
- **THEN** nella collezione del socio compare il badge "Cicerone" con la data dell'approvazione

### Requirement: Amici che hanno confermato
Il conteggio degli amici iscritti e il collegamento ereditato da una domanda di adesione SHALL usare solo iscrizioni di ospiti che hanno confermato il posto.

#### Scenario: Ospite che non conferma
- **WHEN** un ospite arrivato dal link di un socio non conferma il posto dall'email
- **THEN** non conta tra gli amici del socio
